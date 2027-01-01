import { PDFTextField, PDFCheckBox, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFName, PDFHexString, degrees, rgb } from 'pdf-lib';
import { check, tracked } from './common.mjs';

export async function createFields(pdf, doc, fields) {
  const form = pdf.getForm();
  check(fields.length && pdf.getPageCount()===doc.numPages,'Check your form pages.');
  for await (const {page,kind,name,x,y,w,h,required,options} of tracked(fields,'field')) {
    const view = (await doc.getPage(page)).getViewport({scale:1});
    check(name && !form.getFieldMaybe(name),'Use a unique field name on page '+page+'.');
    check([x,y,w,h].every(Number.isFinite) && x>=0 && y>=0 && w>=8 && h>=8 &&
      x+w<=view.width+.001 && y+h<=view.height+.001,'Keep fields inside page '+page+'.');
    let field;
    if (kind==='Checkbox') field = form.createCheckBox(name);
    else if (kind==='Dropdown') {
      check(options.length && new Set(options).size===options.length,'Enter distinct choices for '+name+'.');
      field = form.createDropdown(name);
      field.addOptions(options);
    } else {
      field = form.createTextField(name);
      if (kind==='Multiline') field.enableMultiline();
    }
    if (required) field.enableRequired();
    // pdf-lib expands a widget by half the border on each side. Inset the
    // visible bottom-left anchor before mapping back through the page rotation.
    const [left,bottom] = view.convertToPdfPoint(x+.5,y+h-.5);
    const unit = view.userUnit;
    field.addToPage(pdf.getPage(page-1),{
      x:left,y:bottom,width:(w-1)/unit,height:(h-1)/unit,rotate:degrees(view.rotation),
      borderWidth:1/unit,borderColor:rgb(.31,.42,.6),backgroundColor:rgb(.95,.97,1)
    });
  }
}

export function formData(doc, o) {
  const fields = doc.getForm().getFields();
  check(fields.length, 'No standard form fields found.');
  const values = Object.create(null);
  let input;
  if (o.json) {
    try { input = JSON.parse(o.json); } catch { throw new Error('Enter valid JSON, for example {"Name":"Sam"}.'); }
    check(input && typeof input === 'object' && !Array.isArray(input) && Object.keys(input).length, 'Enter a JSON object with field values.');
  }
  for (const field of fields) {
    const name = field.getName();
    const set = input && Object.hasOwn(input, name);
    const value = input?.[name];
    if (set) check(!field.isReadOnly(), 'Cannot change a read-only field.');
    if (field instanceof PDFCheckBox) {
      if (set) {
        check(typeof value === 'boolean', 'Checkboxes need true or false.');
        if (value) field.check(); else field.uncheck();
      }
      values[name] = field.isChecked();
    } else if (field instanceof PDFTextField) {
      if (set) {
        check(typeof value === 'string', 'Text fields need string values.');
        field.setText(value);
      }
      values[name] = field.getText() || '';
    } else if (field instanceof PDFDropdown || field instanceof PDFOptionList || field instanceof PDFRadioGroup) {
      if (set) {
        check(typeof value === 'string' || (Array.isArray(value) && value.every(item => typeof item === 'string')),
          'Use a string or a list of choices.');
        if (!value.length) field.clear();
        else if (field instanceof PDFRadioGroup) {
          check(typeof value==='string' && field.getOptions().includes(value),'Choose a valid radio option.');
          field.select(value);
        } else {
          const options = field.acroField.getOptions();
          const choices = [value].flat().map(v=>{
            const opt = options.find(o=>o.value.decodeText()===v) ||
              options.find(o=>o.display?.decodeText()===v);
            check(opt || field.isEditable?.(),'Choose a valid field option.');
            return {key:opt?.value ?? PDFHexString.fromText(v),label:opt?.display?.decodeText() ?? v};
          });
          check(choices.length<=1 || field.isMultiselect(),'Choose one option for this field.');
          field.select(choices.map(c=>c.label));
          // pdf-lib builds appearances from display labels. The stored /V
          // must contain the corresponding export values instead.
          if (choices.some(c=>c.key.decodeText()!==c.label)) {
            field.defaultUpdateAppearances(doc.getForm().getDefaultFont());
            const keys = choices.map(c=>c.key);
            field.acroField.dict.set(PDFName.of('V'),keys.length===1?keys[0]:doc.context.obj(keys));
          }
        }
      }
      values[name] = field.getSelected() ?? '';
    }
  }
  if (input) check(Object.keys(input).every(k => Object.hasOwn(values, k)), 'Unknown field. Export form data to check names.');
  return JSON.stringify(values, null, 2);
}

// Widget rectangles use PDF space. Match by dictionary identity, including
// widgets without a /P reference and fields with copies on several pages.
export function widgets(doc,index,view) {
  const form = doc.getForm();
  const page = doc.getPage(index);
  const visible = new Set((page.node.Annots()?.asArray() || []).map(ref=>doc.context.lookup(ref)));
  const fields = [];
  for (const f of form.getFields()) {
    const name = f.getName();
    const base = {name,locked:f.isReadOnly(),required:f.isRequired()};
    if (f instanceof PDFTextField) {
      if (f.isPassword() || f.isFileSelector() || f.isRichFormatted()) continue;
      Object.assign(base,{type:f.isMultiline()?'textarea':'text',value:f.getText()||'',limit:f.getMaxLength()});
    } else if (f instanceof PDFCheckBox) {
      Object.assign(base,{type:'checkbox',value:f.isChecked()});
    } else if (f instanceof PDFRadioGroup) {
      Object.assign(base,{type:'radio',value:f.getSelected()||'',options:f.getOptions()});
    } else if (f instanceof PDFDropdown || f instanceof PDFOptionList) {
      const options = f.acroField.getOptions().map(({value,display})=>[
        value.decodeText(),(display||value).decodeText()
      ]);
      const multiple = f.isMultiselect();
      const selected = f.getSelected();
      for (const v of selected) if (!options.some(([key])=>key===v)) options.push([v,v]);
      Object.assign(base,{type:'select',options,multiple,value:multiple?selected:selected[0]||''});
    } else continue;
    for (const [i,widget] of f.acroField.getWidgets().entries()) {
      // Ignore invisible, hidden and no-view widgets.
      if (!visible.has(widget.dict) || (widget.getFlags() & (1|2|32))) continue;
      const {x,y,width,height} = widget.getRectangle();
      const [a,b] = view.convertToViewportPoint(x,y);
      const [c,d] = view.convertToViewportPoint(x+width,y+height);
      const left = Math.max(0,Math.min(a,c)), top = Math.max(0,Math.min(b,d));
      const w = Math.min(view.width,Math.max(a,c))-left;
      const h = Math.min(view.height,Math.max(b,d))-top;
      const rotation = (view.rotation-(widget.getAppearanceCharacteristics()?.getRotation()||0)+360)%360;
      if (w>0 && h>0) fields.push({...base,option:base.type==='radio'?base.options[i]:undefined,left,top,w,h,rotation});
    }
  }
  return fields.sort((a,b)=>a.top-b.top || a.left-b.left);
}
