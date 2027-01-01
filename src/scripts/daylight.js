// A small, blocking script on illustrated homepages sets the palette before paint.
// Use the county's location and absolute timestamps, never the visitor's location.
(() => {
  const { latitude, longitude } = document.currentScript.dataset;
  const place = { latitude: Number(latitude), longitude: Number(longitude) };
  // Solar position: https://aa.usno.navy.mil/faq/sun_approx
  // Standard sunrise: https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF
  const minute = 60000,
    day = 1440 * minute;
  function sunEvent(dateUTC, direction) {
    const { sin, cos, asin, acos, atan2, PI } = Math;
    const rad = PI / 180,
      lat = place.latitude * rad;
    const noon = dateUTC + (720 - 4 * place.longitude) * minute;
    let time = noon;
    // Refine the solar position at the estimated event, including sunsets after midnight UTC.
    for (let i = 0; i < 2; i++) {
      const d = (time - Date.UTC(2000, 0, 1, 12)) / day;
      const anomaly = (357.529 + 0.98560028 * d) * rad;
      const mean = (280.459 + 0.98564736 * d) * rad;
      const lon = mean + rad * (1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly));
      const tilt = (23.439 - 0.00000036 * d) * rad;
      const dec = asin(sin(tilt) * sin(lon));
      const offset = mean - atan2(cos(tilt) * sin(lon), cos(lon));
      const correction = atan2(sin(offset), cos(offset));
      const angle = acos((sin(-0.833 * rad) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec)));
      time = noon + (4 * minute * (direction * angle - correction)) / rad;
    }
    return Math.round(time / minute) * minute;
  }
  function sunlight(now) {
    // Use the local solar date so the day rolls over at night, regardless of DST.
    const date = Math.floor((now + place.longitude * 4 * minute) / day) * day;
    const dawn = sunEvent(date, -1),
      sunset = sunEvent(date, 1);
    if (now < dawn) return { mode: 'night', next: dawn };
    if (now < sunset) return { mode: 'day', next: sunset };
    return { mode: 'night', next: sunEvent(date + day, -1) };
  }
  let timer;
  function refresh() {
    clearTimeout(timer);
    const now = Date.now();
    const { mode, next } = sunlight(now);
    document.documentElement.dataset.scene = mode;
    timer = setTimeout(refresh, next - now);
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
})();
