import {describe, expect, it} from 'vitest';
import {createTurboWarpBundle, type TurboWarpExtensionOptions, type TurboWarpExtensionPackage} from '../src/index.js';

const options: TurboWarpExtensionOptions = {
  id: 'example', name: 'Example', description: 'Default description.',
  author: 'Example Author', license: 'MPL-2.0', fileName: 'example.js'
};
const source = 'Scratch.extensions.register({getInfo() { return {id: "example", name: "Example", blocks: []}; }});';
const published = {name: '@example/turbowarp-example', version: '1.2.0'};
const build = (value: unknown) => createTurboWarpBundle({...options, package: value as TurboWarpExtensionPackage}, source);

describe('package header', () => {
  it('writes the version and the source between the core lines and the translations', () => {
    const code = createTurboWarpBundle({
      ...options, unsandboxed: 'required', descriptions: {ja: '説明。'},
      package: {...published, repository: {url: 'git+https://github.com/example/turbowarp-example.git'}}
    }, source);
    expect(code).toContain('// License: MPL-2.0\n// Unsandboxed: required\n// Version: 1.2.0\n' +
      '// Package: @example/turbowarp-example\n// Repository: https://github.com/example/turbowarp-example\n// Description[ja]: 説明。\n');
  });

  it('leaves the output byte-identical when the option is omitted', () => {
    expect(createTurboWarpBundle(options, source)).not.toMatch(/Version|Package|Repository/);
  });

  it.each([
    'https://github.com/example/turbowarp-example', 'https://github.com/example/turbowarp-example.git',
    {url: 'https://github.com/example/turbowarp-example/'}
  ])('writes the repository %j as a page address', repository => {
    expect(build({...published, repository})).toContain('// Repository: https://github.com/example/turbowarp-example\n');
  });

  it.each([undefined, 'example/turbowarp-example', 'https://example.com/a/b', 'https://github.com/a/b\n// Unsandboxed: required'])(
    'leaves out the repository %j', repository => {
      const code = build({...published, repository});
      expect(code).toContain('// Version: 1.2.0\n// Package: @example/turbowarp-example\n\n');
      expect(code).not.toContain('Repository');
    });

  it('passes the package to a header callback', () => {
    let received;
    createTurboWarpBundle({...options, package: published, header: metadata => {
      received = metadata.package;
      return '';
    }}, source);
    expect(received).toEqual(published);
  });

  it.each([null, 'text', {}, {name: published.name}, {...published, version: '^1.2.0'}, {...published, version: 'latest'},
    {...published, version: '1.2.0\n// Unsandboxed: not-needed'}, {...published, name: 'a b'}, {...published, repository: 1}])(
    'rejects %j', value => {
      expect(() => build(value)).toThrow(/"package"/);
    });
});
