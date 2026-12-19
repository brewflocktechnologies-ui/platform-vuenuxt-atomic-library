/**
 * Hostile and awkward SVG files. `refused` means the engine must say `svg-forbidden` and store nothing.
 * `cleaned` means the harmless extra is removed and the rest is kept.
 */
export interface SvgCase {
  name: string
  svg: string
  outcome: 'refused' | 'cleaned' | 'clean'
}

const wrap = (inner: string, attrs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"${attrs}>${inner}</svg>`

export const HOSTILE_SVGS: SvgCase[] = [
  {
    name: 'script element',
    svg: wrap('<script>alert(1)</script><rect width="5" height="5"/>'),
    outcome: 'refused',
  },
  {
    name: 'script in a group',
    svg: wrap('<g><script>fetch("//x")</script></g>'),
    outcome: 'refused',
  },
  { name: 'uppercase script', svg: wrap('<SCRIPT>alert(1)</SCRIPT>'), outcome: 'refused' },
  {
    name: 'onload on the root',
    svg: wrap('<rect width="1" height="1"/>', ' onload="alert(1)"'),
    outcome: 'refused',
  },
  {
    name: 'onclick on a shape',
    svg: wrap('<rect width="1" height="1" onclick="alert(1)"/>'),
    outcome: 'refused',
  },
  {
    name: 'onmouseover with odd case',
    svg: wrap('<circle r="2" OnMouseOver="alert(1)"/>'),
    outcome: 'refused',
  },
  {
    name: 'onerror on an image',
    svg: wrap('<image href="x" onerror="alert(1)"/>'),
    outcome: 'refused',
  },
  {
    name: 'javascript link on an anchor',
    svg: wrap('<a href="javascript:alert(1)"><rect width="1" height="1"/></a>'),
    outcome: 'refused',
  },
  {
    name: 'javascript fill',
    svg: wrap('<rect width="1" height="1" fill="javascript:alert(1)"/>'),
    outcome: 'refused',
  },
  {
    name: 'foreignObject with html',
    svg: wrap('<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">hi</div></foreignObject>'),
    outcome: 'refused',
  },
  { name: 'iframe', svg: wrap('<iframe src="https://example.com"/>'), outcome: 'refused' },
  { name: 'object', svg: wrap('<object data="x.swf"/>'), outcome: 'refused' },
  { name: 'embed', svg: wrap('<embed src="x"/>'), outcome: 'refused' },
  {
    name: 'animate that changes href',
    svg: wrap('<a><animate attributeName="href" to="javascript:alert(1)"/></a>'),
    outcome: 'refused',
  },
  {
    name: 'set that changes href',
    svg: wrap('<a><set attributeName="href" to="javascript:alert(1)"/></a>'),
    outcome: 'refused',
  },
  {
    name: 'animateTransform',
    svg: wrap(
      '<rect width="1" height="1"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1s"/></rect>',
    ),
    outcome: 'refused',
  },
  {
    name: 'external entity (XXE)',
    svg: '<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg"><text>&xxe;</text></svg>',
    outcome: 'refused',
  },
  {
    name: 'billion laughs',
    svg: '<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY a "aaaaaaaaaa"><!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;"><!ENTITY c "&b;&b;&b;&b;&b;&b;&b;&b;&b;&b;">]><svg xmlns="http://www.w3.org/2000/svg"><title>&c;</title></svg>',
    outcome: 'refused',
  },
  {
    name: 'doctype only',
    svg: '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd"><svg xmlns="http://www.w3.org/2000/svg"/>',
    outcome: 'refused',
  },
  {
    name: 'style sheet instruction',
    svg: '<?xml-stylesheet href="http://evil/x.css"?><svg xmlns="http://www.w3.org/2000/svg"/>',
    outcome: 'refused',
  },
  { name: 'CDATA script', svg: wrap('<script><![CDATA[alert(1)]]></script>'), outcome: 'refused' },
  {
    name: 'external url in fill',
    svg: wrap('<rect width="1" height="1" fill="url(https://evil/x.svg#a)"/>'),
    outcome: 'refused',
  },
  {
    name: 'external url in clip-path',
    svg: wrap('<g clip-path="url(//evil/x#c)"/>'),
    outcome: 'refused',
  },
  {
    name: 'data uri in fill',
    svg: wrap('<rect width="1" height="1" fill="data:text/html,x"/>'),
    outcome: 'refused',
  },
  {
    name: 'vbscript',
    svg: wrap('<rect width="1" height="1" fill="vbscript:x"/>'),
    outcome: 'refused',
  },
  {
    name: 'css import in a value',
    svg: wrap('<rect width="1" height="1" fill="@import x"/>'),
    outcome: 'refused',
  },
  {
    name: 'angle bracket in a value',
    svg: wrap('<rect width="1" height="1" fill="x&lt;script&gt;"/>'),
    outcome: 'refused',
  },
  {
    name: 'use with an external file',
    svg: wrap('<use href="https://evil/x.svg#a"/>'),
    outcome: 'cleaned',
  },
  {
    name: 'nested use',
    svg: wrap(
      '<defs><g id="a"><use href="#b"/></g><g id="b"><use href="#a"/></g></defs><use href="#a"/>',
    ),
    outcome: 'cleaned',
  },
  {
    name: 'style element with import',
    svg: wrap('<style>@import url(https://evil/x.css);</style><rect width="1" height="1"/>'),
    outcome: 'cleaned',
  },
  {
    name: 'style attribute',
    svg: wrap('<rect width="1" height="1" style="fill:url(https://evil)"/>'),
    outcome: 'cleaned',
  },
  {
    name: 'class attribute',
    svg: wrap('<rect width="1" height="1" class="x"/>'),
    outcome: 'cleaned',
  },
  {
    name: 'image tag',
    svg: wrap('<image href="https://evil/track.png" width="1" height="1"/>'),
    outcome: 'cleaned',
  },
  {
    name: 'filter with an external reference',
    svg: wrap(
      '<filter id="f"><feImage href="https://evil/x"/></filter><rect filter="url(#f)" width="1" height="1"/>',
    ),
    outcome: 'cleaned',
  },
  { name: 'text element', svg: wrap('<text x="1" y="1">hello</text>'), outcome: 'cleaned' },
  {
    name: 'metadata with markup',
    svg: wrap('<metadata><rdf:RDF xmlns:rdf="x"/></metadata><rect width="1" height="1"/>'),
    outcome: 'cleaned',
  },
  {
    name: 'external gradient reference',
    svg: wrap('<linearGradient id="g" href="https://evil/g.svg#x"/>'),
    outcome: 'cleaned',
  },
  {
    name: 'two roots',
    svg: '<svg xmlns="http://www.w3.org/2000/svg"/><svg xmlns="http://www.w3.org/2000/svg"/>',
    outcome: 'refused',
  },
  { name: 'not an svg root', svg: '<html><body>hi</body></html>', outcome: 'refused' },
  { name: 'empty file', svg: '', outcome: 'refused' },
  {
    name: 'far too many shapes',
    svg: wrap('<rect width="1" height="1"/>'.repeat(2100)),
    outcome: 'refused',
  },
  {
    name: 'nested far too deep',
    svg: wrap('<g>'.repeat(40) + '</g>'.repeat(40)),
    outcome: 'refused',
  },
  {
    name: 'one huge attribute',
    svg: wrap(`<path d="${'M0 0L1 1'.repeat(15000)}"/>`),
    outcome: 'refused',
  },
]

export const GOOD_SVGS: SvgCase[] = [
  {
    name: 'plain shapes',
    svg: wrap(
      '<g fill="#3b43b8"><rect x="1" y="1" width="8" height="8" rx="2"/><circle cx="5" cy="5" r="2" fill="#fff"/></g>',
    ),
    outcome: 'clean',
  },
  {
    name: 'gradient and clip',
    svg: wrap(
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><clipPath id="c"><rect width="5" height="5"/></clipPath></defs><rect width="10" height="10" fill="url(#g)" clip-path="url(#c)"/>',
    ),
    outcome: 'clean',
  },
  {
    name: 'title and description',
    svg: wrap(
      '<title>Logo</title><desc>Company logo</desc><path d="M0 0L10 10" stroke="#000" stroke-width="2"/>',
    ),
    outcome: 'clean',
  },
]
