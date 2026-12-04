import {describe, it, expect} from 'vitest';
import {mount} from '@vue/test-utils';
import {createRequire} from 'node:module';
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

// Resolve the formatter's own dependencies, so these checks exercise the
// scoped security overrides rather than an unrelated top-level installation.
const require = createRequire(import.meta.url);
const formatterRequire = createRequire(require.resolve('js-beautify'));
const editorconfig = formatterRequire('editorconfig');
const {globSync, hasMagic} = formatterRequire('glob');

describe('updated Vue test tooling compatibility', () => {
  it('preserves Vue Test Utils formatted HTML output', () => {
    const wrapper = mount({template: '<section><h1>ArticleHub</h1><p>Example</p></section>'});
    try {
      expect(wrapper.html()).toBe('<section>\n  <h1>ArticleHub</h1>\n  <p>Example</p>\n</section>');
      expect(wrapper.html({raw: true})).toBe('<section><h1>ArticleHub</h1><p>Example</p></section>');
    } finally {
      wrapper.unmount();
    }
  });

  it('preserves synchronous and asynchronous EditorConfig resolution', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'chapter09-editorconfig-'));
    try {
      writeFileSync(join(directory, '.editorconfig'), 'root = true\n\n[*.js]\nindent_style = space\nindent_size = 2\n');
      const file = join(directory, 'example.js');
      const expected = {indent_style: 'space', indent_size: 2, tab_width: 2};
      expect(editorconfig.parseSync(file)).toMatchObject(expected);
      expect(await editorconfig.parse(file)).toMatchObject(expected);
    } finally {
      rmSync(directory, {recursive: true, force: true});
    }
  });

  it('preserves formatter glob expansion and ignore handling', () => {
    const directory = mkdtempSync(join(tmpdir(), 'chapter09-glob-'));
    try {
      for (const name of ['keep.js', 'skip.js', 'notes.txt']) writeFileSync(join(directory, name), '');
      expect(hasMagic('*.js')).toBe(true);
      expect(globSync('*.js', {cwd: directory, ignore: ['skip.js']})).toEqual(['keep.js']);
    } finally {
      rmSync(directory, {recursive: true, force: true});
    }
  });
});
