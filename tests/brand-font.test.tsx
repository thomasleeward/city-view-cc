import {test} from 'vitest';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {RichInline,richEditorDocument,richEditorValue} from '../src/lib/proofadmin/rich-text';
import {googleFontUrl} from '../src/lib/proofadmin/typography';
for(const font of ['Gloock','Tenor Sans']) test(`${font} renders at its supported regular weight`,()=>{
 const value='richtext:v1:'+JSON.stringify({type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'Synthetic brand copy',marks:[{type:'textStyle',attrs:{fontFamily:font}}]}]}]});
 assert.match(richEditorValue(richEditorDocument(value)),new RegExp(font));
 assert.match(renderToStaticMarkup(createElement(RichInline,{text:value})),new RegExp('font-family[^>]*'+font));
 assert.equal(googleFontUrl(font),`https://fonts.googleapis.com/css2?family=${font.replace(' ','+')}&display=swap`);
});
