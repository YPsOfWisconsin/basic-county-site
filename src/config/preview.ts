// Set only by the Deploy Preview build context in netlify.toml.
export const deployPreview = import.meta.env.PUBLIC_DEPLOY_PREVIEW === 'true';
// Button comparisons add a control without changing any other preview features.
export const compareMembership = deployPreview && import.meta.env.PUBLIC_COMPARE_MEMBERSHIP === 'true';
