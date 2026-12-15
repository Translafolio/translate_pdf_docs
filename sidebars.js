/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  docsSidebar: [
    'introduction',
    {
      type: 'category',
      label: 'Getting Started',
      items: [
        'getting-started/installation',
      ],
    },
    {
      type: 'category',
      label: 'SDK',
      items: ['sdk/sdk', 'sdk/configuration', 'sdk/errors'],
    },
    'artifacts',
    'caught-errors',
    'end-to-end',
    'configure_llm',
    'glossary',
    'ocr-in-depth',
    'translation-in-depth',
    'text2pdf-in-depth',
  ],
};

module.exports = sidebars;
