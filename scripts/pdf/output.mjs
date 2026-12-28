import { zipSync, strToU8 } from 'fflate';
import { check, result, report } from './common.mjs';

const xml = '<?xml version="1.0" encoding="UTF-8"?>';
const escape = s => s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, '')
  .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const schema = 'http://schemas.openxmlformats.org/';
const ns = schema + 'officeDocument/2006/relationships';
const office = 'application/vnd.openxmlformats-officedocument.';
const odf = 'application/vnd.oasis.opendocument.';
const rels = links => '<Relationships xmlns="' + schema + 'package/2006/relationships">' +
  links.map(([type,target],i) => '<Relationship Id="rId' + (i+1) + '" Type="' + ns + '/' + type + '" Target="' + target + '"/>').join('') + '</Relationships>';

function pack(ext, type, files) {
  const bytes = {};
  let count = 0;
  for (const [name,value] of Object.entries(files)) {
    bytes[name] = typeof value !== 'string' ? value : strToU8(name === 'mimetype' ? value : xml + value);
    count += bytes[name].length;
    check(count <= 60 * 1024 ** 2, 'Choose fewer pages or lower resolution.');
  }
  return result('document.' + ext, zipSync(bytes, {level:0}), type);
}
function ooxml(ext, type, main, files, parts = {}) {
  const types = { [main]: type + '.main', ...parts };
  files['_rels/.rels'] = rels([['officeDocument', main]]);
  files['[Content_Types].xml'] = '<Types xmlns="' + schema + 'package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>' +
    Object.entries(types).map(([name,mime]) => '<Override PartName="/' + name + '" ContentType="' + office + mime + '+xml"/>').join('') + '</Types>';
  return pack(ext, office + type, files);
}

function openDocument(ext, kind, body, media = {}) {
  const type = odf + kind;
  const namespaces = ['office','text','table','draw','presentation'].map(n =>
    ' xmlns:' + n + '="urn:oasis:names:tc:opendocument:xmlns:' + (n === 'draw' ? 'drawing' : n) + ':1.0"').join('');
  const manifest = (path, mime) => '<manifest:file-entry manifest:full-path="' + path + '" manifest:media-type="' + mime + '"/>';
  return pack(ext,type,{
    mimetype:type,
    'META-INF/manifest.xml': '<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">' +
      manifest('/',type) + manifest('content.xml','text/xml') + Object.keys(media).map(p => manifest(p,'image/jpeg')).join('') + '</manifest:manifest>',
    'content.xml':'<office:document-content office:version="1.2"' + namespaces +
      ' xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"><office:body><office:' +
      kind + '>' + body + '</office:' + kind + '></office:body></office:document-content>', ...media
  });
}

function ebook(pages) {
  const entries = pages.map((s,i) => '<li><a href="book.xhtml#p' + i + '">Page ' + (i+1) + '</a></li>').join('');
  const page = body => '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Document</title></head><body>' + body + '</body></html>';
  return pack('epub','application/epub+zip',{
    mimetype:'application/epub+zip',
    'META-INF/container.xml':'<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
    'book.opf':'<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Document</dc:title><dc:language>und</dc:language><dc:identifier id="id">urn:uuid:' +
      crypto.randomUUID() + '</dc:identifier><meta property="dcterms:modified">' + new Date().toISOString().slice(0,19) + 'Z</meta></metadata><manifest><item id="main" href="book.xhtml" media-type="application/xhtml+xml"/><item id="toc" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="main"/></spine></package>',
    'nav.xhtml':page('<nav epub:type="toc"><h1>Contents</h1><ol>' + entries + '</ol></nav>'),
    'book.xhtml':page(pages.map((s,i) => '<section id="p' + i + '"><p>' + s.replaceAll('\n','<br/>') + '</p></section>').join(''))
  });
}

export function exportText(id, texts) {
  check(texts.some(s => s.trim()), 'No selectable text found. Scans may need OCR.');
  check(texts.join('').length <= 1000000, 'Choose fewer pages. Maximum one million characters.');
  const pages = texts.map(escape);
  if (id === 'epub') return ebook(pages);
  if (id === 'markdown') return report('document.md',pages.map((s,i) =>
    '## Page ' + (i+1) + '\n\n' + s.replace(/([\\\x60*_{}[\]()#+.!|~-])/g,'\\$1')).join('\n\n'));
  if (id === 'html') return report('document.html','<!doctype html><meta charset="utf-8"><title>Document</title>' +
    pages.map(s => '<section><p>' + s.replaceAll('\n','<br>') + '</p></section>').join('\n'));
  if (id === 'rtf') {
    const body = texts.map(s => s.replace(/[\\{}]/g,'\\$&').replace(/\n/g,'\\par\n').replace(/[^\x20-\x7e\n]/g,
      ch => '\\u' + ((ch.charCodeAt(0) << 16) >> 16) + '?')).join('\\page\n');
    return report('document.rtf','{\\rtf1\\ansi\\uc1 ' + body + '}');
  }
  const rows = pages.flatMap(s => s.split(/\r?\n/));
  check(rows.length <= 50000, 'Choose fewer than 50,000 lines.');
  if (id === 'odt') return openDocument('odt','text',rows.map(s => '<text:p>' + s + '</text:p>').join(''));
  if (id === 'word') return ooxml('docx','wordprocessingml.document','word/document.xml',{
    'word/document.xml':'<w:document xmlns:w="' + schema + 'wordprocessingml/2006/main"><w:body>' +
      pages.map(s => s.split('\n').map(line => '<w:p><w:r><w:t xml:space="preserve">' + line + '</w:t></w:r></w:p>').join(''))
        .join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>') + '</w:body></w:document>'
  });
  let cells = 0;
  const table = rows.map(row => {
    const values = row.split(/\t| {2,}/);
    cells += values.length;
    check(values.length <= 1024 && cells < 150000 && values.every(v => v.length <= 32767), 'Choose a smaller table with shorter cells.');
    return values;
  });
  if (id === 'ods') return openDocument('ods','spreadsheet','<table:table table:name="Text">' +
    table.map(row => '<table:table-row>' + row.map(s => '<table:table-cell office:value-type="string"><text:p>' + s + '</text:p></table:table-cell>').join('') + '</table:table-row>').join('') + '</table:table>');
  const spreadsheet = schema + 'spreadsheetml/2006/main';
  return ooxml('xlsx','spreadsheetml.sheet','xl/workbook.xml',{
    'xl/workbook.xml':'<workbook xmlns="' + spreadsheet + '" xmlns:r="' + ns + '"><sheets><sheet name="Text" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':rels([['worksheet','worksheets/sheet1.xml']]),
    'xl/worksheets/sheet1.xml':'<worksheet xmlns="' + spreadsheet + '"><sheetData>' +
      table.map(row => '<row>' + row.map(s => '<c t="inlineStr"><is><t xml:space="preserve">' + s + '</t></is></c>').join('') + '</row>').join('') + '</sheetData></worksheet>'
  },{'xl/worksheets/sheet1.xml':'spreadsheetml.worksheet'});
}

function fit(width, height, w, h) {
  const scale = Math.min(w/width,h/height);
  const cx = Math.round(width*scale), cy = Math.round(height*scale);
  return { x:Math.round((w-cx)/2), y:Math.round((h-cy)/2), cx, cy };
}

export function slides(id, images) {
  const files = {}, parts = {};
  if (id === 'odp') {
    const body = images.map(({bytes,width,height}, i) => {
      const path = 'Pictures/' + i + '.jpg';
      files[path] = bytes;
      const {x,y,cx,cy} = fit(width,height,280,210);
      return '<draw:page draw:name="Slide ' + (i+1) + '"><draw:frame svg:x="' + x + 'mm" svg:y="' + y + 'mm" svg:width="' + cx +
        'mm" svg:height="' + cy + 'mm"><draw:image xlink:type="simple" xlink:href="' + path + '"/></draw:frame></draw:page>';
    }).join('');
    return openDocument('odp','presentation',body,files);
  }
  const pres = 'presentationml.';
  const xmlns = ' xmlns:p="' + schema + 'presentationml/2006/main" xmlns:a="' + schema + 'drawingml/2006/main" xmlns:r="' + ns + '"';
  const tree = content => '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>' + content + '</p:spTree></p:cSld>';
  const links = [['slideMaster','slideMasters/master.xml']];
  files['ppt/slideMasters/master.xml'] = '<p:sldMaster' + xmlns + '>' + tree('') +
    '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>';
  files['ppt/slideMasters/_rels/master.xml.rels'] = rels([['slideLayout','../slideLayouts/blank.xml'],['theme','../theme/theme.xml']]);
  files['ppt/slideLayouts/blank.xml'] = '<p:sldLayout type="blank"' + xmlns + '>' + tree('') + '</p:sldLayout>';
  files['ppt/slideLayouts/_rels/blank.xml.rels'] = rels([['slideMaster','../slideMasters/master.xml']]);
  parts['ppt/slideMasters/master.xml'] = pres + 'slideMaster';
  parts['ppt/slideLayouts/blank.xml'] = pres + 'slideLayout';
  parts['ppt/theme/theme.xml'] = 'theme';
  const colors = ['dk1','lt1','dk2','lt2','accent1','accent2','accent3','accent4','accent5','accent6','hlink','folHlink'];
  const font = '<a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/>';
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  files['ppt/theme/theme.xml'] = '<a:theme xmlns:a="' + schema + 'drawingml/2006/main" name="MMT"><a:themeElements><a:clrScheme name="MMT">' +
    colors.map(c => '<a:' + c + '><a:srgbClr val="' + (c.startsWith('lt') ? 'FFFFFF' : '20242B') + '"/></a:' + c + '>').join('') +
    '</a:clrScheme><a:fontScheme name="MMT"><a:majorFont>' + font + '</a:majorFont><a:minorFont>' + font + '</a:minorFont></a:fontScheme>' +
    '<a:fmtScheme name="MMT"><a:fillStyleLst>' + fill.repeat(3) + '</a:fillStyleLst><a:lnStyleLst>' + ('<a:ln>' + fill + '</a:ln>').repeat(3) +
    '</a:lnStyleLst><a:effectStyleLst>' + '<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3) + '</a:effectStyleLst><a:bgFillStyleLst>' +
    fill.repeat(3) + '</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';
  const ids = images.map(({bytes,width,height},index) => {
    const n = index+1;
    const path = 'slides/slide' + n + '.xml';
    const {x,y,cx,cy} = fit(width,height,9144000,6858000);
    links.push(['slide',path]);
    files['ppt/media/' + n + '.jpg'] = bytes;
    files['ppt/slides/_rels/slide' + n + '.xml.rels'] = rels([['image','../media/' + n + '.jpg'],['slideLayout','../slideLayouts/blank.xml']]);
    files['ppt/' + path] = '<p:sld' + xmlns + '>' + tree(
      '<p:pic><p:nvPicPr><p:cNvPr id="2" name="Page ' + n + '"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>' +
      '<p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>') + '</p:sld>';
    parts['ppt/' + path] = pres + 'slide';
    return '<p:sldId id="' + (256+index) + '" r:id="rId' + (n+1) + '"/>';
  }).join('');
  files['ppt/_rels/presentation.xml.rels'] = rels(links);
  files['ppt/presentation.xml'] = '<p:presentation' + xmlns + '><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>' +
    ids + '</p:sldIdLst><p:sldSz cx="9144000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>';
  return ooxml('pptx',pres + 'presentation','ppt/presentation.xml',files,parts);
}
