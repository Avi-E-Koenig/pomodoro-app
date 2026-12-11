// CUBE blocks use BEM-style names (block__element--modifier) on kebab-case words; compositions and utilities are single kebab-case words.
const config = {
  extends: ['stylelint-config-standard-scss'],
  rules: {
    // Blank lines group related tokens (colours, fonts, spacing) in the tokens partial
    'scss/dollar-variable-empty-line-before': null,
    'custom-property-empty-line-before': null,
    'selector-class-pattern': [
      '^[a-z][a-z0-9]*(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?$',
      { message: 'Use BEM: kebab-case block, optional __element / --modifier' },
    ],
  },
};

export default config;
