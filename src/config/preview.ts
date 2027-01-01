// Set only by the Deploy Preview build context in netlify.toml.
export const deployPreview = import.meta.env.PUBLIC_DEPLOY_PREVIEW === 'true';
