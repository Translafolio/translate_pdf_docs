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
    {
      type: 'category',
      label: 'General',
      items: [
        'general/artifacts',
        'general/caught-errors',
        'general/end-to-end',
        'general/configure_llm',
        'general/ocr-in-depth',
        'general/translation-in-depth',
        'general/text2pdf-in-depth',
      ],
    },
  ],
};

module.exports = sidebars;
