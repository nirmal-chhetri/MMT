window.MMT.panels ||= {};
window.MMT.panels['image-convert'] = {
  template: 'image',
  mount(_workspace, ctx) {
    return setupImage(ctx.id, ctx.core);
  }
};
