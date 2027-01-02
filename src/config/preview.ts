// All Deploy Previews stay isolated from live integrations, including design reviews.
export const deployPreview = import.meta.env.PUBLIC_DEPLOY_PREVIEW === 'true';
export const compareMembership = deployPreview && import.meta.env.PUBLIC_COMPARE_MEMBERSHIP === 'true';
export const showDemo = deployPreview && !compareMembership;
export const googleClientId = deployPreview ? '' : import.meta.env.PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';
