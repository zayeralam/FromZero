(function (root) {
  'use strict';

  const LANGUAGES = [
    'JavaScript', 'TypeScript', 'Objective-C', 'Visual Basic', 'Common Lisp',
    'WebAssembly', 'Node.js', 'C++', 'C#', 'Python', 'Java', 'Go', 'Rust',
    'Ruby', 'PHP', 'Swift', 'Kotlin', 'Scala', 'Dart', 'Perl', 'Lua',
    'Haskell', 'Elixir', 'Erlang', 'Clojure', 'Bash', 'PowerShell', 'Shell',
    'SQL', 'Julia', 'Zig', 'OCaml', 'Fortran', 'MATLAB', 'Solidity',
    'Assembly', 'HTML', 'CSS', 'C', 'R', 'F#', 'Groovy', 'Crystal', 'Nim',
    'V', 'Verilog', 'VHDL', 'React', 'Tcl', 'Prolog', 'Scheme', 'Ada',
    'Pascal', 'Delphi', 'Cobol', 'Lisp', 'Pony', 'Elm', 'Svelte', 'Vue',
    'Angular'
  ];

  const ALIASES = {
    golang: 'Go', javascript: 'JavaScript', js: 'JavaScript',
    typescript: 'TypeScript', ts: 'TypeScript', py: 'Python',
    cpp: 'C++', cxx: 'C++', cs: 'C#', rb: 'Ruby', rs: 'Rust',
    kt: 'Kotlin', sh: 'Shell', bash: 'Bash', ps: 'PowerShell',
    node: 'Node.js'
  };

  function stripMarkdown(value) {
    return String(value || '')
      .replace(/\\([\\\`*_{}\[\]()#+.!|>~-])/g, '$1')
      .replace(/[*_]/g, '')
      .replace(/\`/g, '')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function hasToken(text, token) {
    const source = String(text || '').toLocaleLowerCase();
    const needle = token.toLocaleLowerCase();
    let index = source.indexOf(needle);

    while (index !== -1) {
      const before = index === 0 ? '' : source[index - 1];
      const afterIndex = index + needle.length;
      const after = afterIndex >= source.length ? '' : source[afterIndex];
      if (!/[a-z0-9]/i.test(before) && !/[a-z0-9]/i.test(after)) return true;
      index = source.indexOf(needle, index + 1);
    }

    return false;
  }

  function detectLanguage(value) {
    const text = stripMarkdown(value);
    const aliases = Object.keys(ALIASES).sort(function (a, b) {
      return b.length - a.length;
    });

    for (const alias of aliases) {
      if (hasToken(text, alias)) return ALIASES[alias];
    }

    const candidates = LANGUAGES.slice().sort(function (a, b) {
      return b.length - a.length;
    });

    for (const language of candidates) {
      if (hasToken(text, language)) return language;
    }

    return 'Not specified';
  }

  function cleanTitle(value) {
    return stripMarkdown(value).replace(/^\[[^\]]*\]\s*/, '').trim();
  }

  function safeHttpUrl(value) {
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      return parsed.href;
    } catch (_) {
      return null;
    }
  }

  function parse(markdown) {
    const categories = [];
    const seenUrls = new Set();
    let current = null;
    const lines = String(markdown || '').split(/\r?\n/);
    const headingPattern = /^(#{2,4})\s+(.+?)\s*#*\s*$/;
    const linkPattern = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
    const ignoredHeadings = /^(tutorials|contribute|contributing|license|table of contents)$/i;

    for (const line of lines) {
      const heading = line.match(headingPattern);

      if (heading) {
        const level = heading[1].length;
        const name = cleanTitle(heading[2]);

        if (level === 4 && !ignoredHeadings.test(name)) {
          current = { name: name, items: [] };
          categories.push(current);
        } else {
          current = null;
        }
        continue;
      }

      if (!current) continue;

      linkPattern.lastIndex = 0;
      let match;
      while ((match = linkPattern.exec(line)) !== null) {
        const title = cleanTitle(match[1]);
        const url = safeHttpUrl(match[2]);
        if (!title || !url || seenUrls.has(url)) continue;

        seenUrls.add(url);
        current.items.push({
          title: title,
          url: url,
          language: detectLanguage(match[1])
        });
      }
    }

    return categories.filter(function (category) {
      return category.items.length > 0;
    });
  }

  const api = {
    parse: parse,
    detectLanguage: detectLanguage,
    languages: LANGUAGES.slice()
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FromZeroParser = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
