import base from './playwright.config';

const config = { ...base, use: { ...base.use, channel: undefined } };

export default config;
