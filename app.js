'use strict';
(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const form = $('#cv-form'), paper = $('#resume'), content = $('#cv-content'), viewport = $('#paper-viewport');
  const workspace = $('#workspace'), status = $('#page-status');
  const fieldNames = ['name','job','summary','email','phone','location','website','skills'];
  const allowedColors = ['#254c3d','#253c63','#623d53','#454b55'];
  const screenTitle = document.title;
  const mm = 96 / 25.4;
  const maxContentHeight = (297 - 28 - 1) * mm;
  let raf = 0;
  const value = (node) => node.value.trim();
  const get = (key) => value(form.elements[key]);
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function readEntries(kind) {
    return $$('.entry', $('#' + kind + '-list')).map(entry => {
      const obj = {};
      ['title','place','period','details'].forEach(key => obj[key] = value($('[data-field="' + key + '"]', entry)));
      return obj;
    }).filter(entry => Object.values(entry).some(Boolean));
  }
  function addEntry(kind, values = {}, focus = false) {
    const template = $('#' + kind + '-template');
    const entry = template.content.firstElementChild.cloneNode(true);
    for (const key of ['title','place','period','details']) $('[data-field="' + key + '"]', entry).value = values[key] || '';
    $('#' + kind + '-list').append(entry);
    if (focus) $('[data-field="title"]', entry).focus();
    return entry;
  }
  function hasData() {
    return fieldNames.some(k => get(k)) || readEntries('experience').length > 0 || readEntries('education').length > 0;
  }
  function section(title) {
    const node = el('section','cv-section');
    node.append(el('h3','',title));
    content.append(node);
    return node;
  }
  function renderEntries(title, entries) {
    if (!entries.length) return;
    const group = section(title);
    for (const item of entries) {
      const article = el('div','cv-entry');
      if (item.title || item.period) {
        const top = el('div','cv-entry-top');
        if (item.title) top.append(el('strong','',item.title));
        if (item.period) top.append(el('span','cv-period',item.period));
        article.append(top);
      }
      if (item.place) article.append(el('div','cv-place',item.place));
      if (item.details) article.append(el('p','',item.details));
      group.append(article);
    }
  }
  function render() {
    const template = $('input[name="template"]:checked').value === 'modern' ? 'modern' : 'classic';
    const color = $('input[name="color"]:checked').value;
    paper.className = 'paper ' + template;
    paper.style.setProperty('--cv-color',allowedColors.includes(color) ? color : allowedColors[0]);
    const empty = !hasData();
    paper.classList.toggle('placeholder-cv',empty);
    content.replaceChildren();
    const head = el('header','cv-head');
    head.append(el('h2','cv-name',get('name') || 'اسمك الكامل'));
    if (get('job') || empty) head.append(el('p','cv-role',get('job') || 'المسمى الوظيفي'));
    const contacts = ['phone','email','location','website'].map(key => ({key,text:get(key)})).filter(c => c.text);
    if (contacts.length || empty) {
      const row = el('div','cv-contact');
      if (empty) {
        row.append(el('span','','رقم الهاتف'),el('span','','البريد الإلكتروني'),el('span','','المدينة'));
      } else for (const c of contacts) {
        const span = el('span');
        const bdi = el('bdi','',c.text); bdi.dir = c.key === 'location' ? 'auto' : 'ltr';
        span.append(bdi);row.append(span);
      }
      head.append(row);
    }
    content.append(head);
    if (get('summary') || empty) section('النبذة المهنية').append(el('p','',get('summary') || 'نبذة مختصرة عن خبرتك ومهاراتك وأهدافك المهنية.'));
    renderEntries('الخبرات العملية',empty ? [{title:'المسمى الوظيفي',place:'اسم الجهة',period:'الفترة الزمنية',details:'أبرز المسؤوليات والإنجازات المهنية.'}] : readEntries('experience'));
    renderEntries('المؤهلات العلمية',empty ? [{title:'الدرجة العلمية / التخصص',place:'اسم المؤسسة التعليمية',period:'سنة التخرج',details:''}] : readEntries('education'));
    const skills = [...new Set(get('skills').split(/[,،;؛\n]+/).map(s => s.trim()).filter(Boolean))];
    if (skills.length || empty) {
      const list = el('ul','cv-skills');
      for (const skill of (empty ? ['المهارة الأولى','المهارة الثانية','المهارة الثالثة'] : skills)) list.append(el('li','',skill));
      section('المهارات').append(list);
    }
    measure();
  }
  function measure() {
    if (viewport.clientWidth === 0) return;
    const sizes = [14,13.5,13,12.5,12];
    for (const size of sizes) {
      paper.style.setProperty('--cv-size',size + 'px');
      if (content.offsetHeight <= maxContentHeight) break;
    }
    const overflow = content.offsetHeight > maxContentHeight;
    status.textContent = overflow ? 'محتوى طويل: سيظهر في أكثر من صفحة A4 دون قصّ.' : '✓ مناسب لصفحة A4 واحدة';
    status.classList.toggle('warn',overflow);
    const scale = Math.min(1, viewport.clientWidth / paper.offsetWidth);
    paper.style.transform = 'scale(' + scale + ')';
    const height = Math.ceil(paper.offsetHeight * scale) + 'px';
    if (viewport.style.height !== height) viewport.style.height = height;
  }
  function schedule() {
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {raf = 0; render();});
  }
  function setView(view, scroll = false) {
    workspace.dataset.view = view;
    for (const button of $$('.mobile-tab')) {
      const selected = button.dataset.view === view;
      button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));
    }
    render();
    if (scroll) $('.mobile-tabs').scrollIntoView({block:'start',behavior:'auto'});
  }
  function resetFields() {
    form.reset();
    $('#experience-list').replaceChildren();
    $('#education-list').replaceChildren();
    addEntry('experience'); addEntry('education');
    $('#name').removeAttribute('aria-invalid');
  }
  function demo() {
    if (hasData() && !window.confirm('سيستبدل النموذج التوضيحي بياناتك الحالية. هل تريد المتابعة؟')) return;
    resetFields();
    const data = {
      name:'سارة أحمد العتيبي',job:'أخصائية إدارة مشاريع',
      summary:'أخصائية إدارة مشاريع بخبرة ثلاث سنوات في تنسيق فرق العمل ومتابعة مؤشرات الأداء. أسعى لتطوير العمليات وتحقيق نتائج قابلة للقياس من خلال التخطيط والتواصل الفعّال.',
      email:'sara@example.com',phone:'+966 5X XXX XXXX',location:'الرياض، السعودية',website:'',
      skills:'إدارة المشاريع، تحليل البيانات، Excel، إعداد التقارير، التواصل، إدارة الوقت'
    };
    for (const key of fieldNames) form.elements[key].value = data[key] || '';
    $('#experience-list').replaceChildren();
    addEntry('experience',{title:'أخصائية إدارة مشاريع',place:'شركة افتراضية للتطوير',period:'٢٠٢٣ – الآن',details:'متابعة خطط المشاريع وتنسيق فرق العمل. إعداد تقارير أسبوعية لمؤشرات الأداء وتحسين آلية تسليم المهام.'});
    addEntry('experience',{title:'منسقة مشاريع',place:'مؤسسة افتراضية للخدمات',period:'٢٠٢١ – ٢٠٢٣',details:'تنظيم الجداول الزمنية وإعداد محاضر الاجتماعات ومتابعة تنفيذ التوصيات.'});
    $('#education-list').replaceChildren();
    addEntry('education',{title:'بكالوريوس إدارة الأعمال',place:'جامعة افتراضية',period:'٢٠٢١',details:'تخصص إدارة الأعمال.'});
    setView('edit');
  }
  function doPrint() {
    if (!get('name')) {
      setView('edit');
      $('#name').setAttribute('aria-invalid','true');
      $('#name').setCustomValidity('يرجى إدخال الاسم الكامل قبل الطباعة.');
      $('#name').focus();$('#name').reportValidity();
      return;
    }
    $('#name').setCustomValidity('');
    if (window.matchMedia('(max-width: 879px)').matches) setView('preview'); else render();
    document.title = 'سيرة ذاتية - ' + get('name');
    window.print();
  }
  form.addEventListener('submit',e => e.preventDefault());
  form.addEventListener('input',e => {
    if (e.target.id === 'name'){e.target.setCustomValidity('');e.target.removeAttribute('aria-invalid');}
    schedule();
  });
  form.addEventListener('click',e => {
    const remove = e.target.closest('.remove');
    if (remove){remove.closest('.entry').remove();render();}
  });
  ['experience','education'].forEach(kind=> $('#add-' + kind).addEventListener('click',()=>{addEntry(kind,{},true);schedule();}));
  $$('input[name="template"],input[name="color"]').forEach(input => input.addEventListener('change',render));
  $$('.mobile-tab').forEach(button => button.addEventListener('click',()=>setView(button.dataset.view,true)));
  $('#demo').addEventListener('click',demo);
  $('#clear').addEventListener('click',()=>{if(!hasData() || window.confirm('هل تريد مسح جميع بيانات السيرة الحالية؟')){resetFields();setView('edit');}});
  $('#print').addEventListener('click',doPrint);
  $('#print-secondary').addEventListener('click',doPrint);
  window.addEventListener('beforeprint',()=>{if (get('name')) {setView('preview');render();}});
  window.addEventListener('afterprint',()=>{document.title=screenTitle;});
  if (window.ResizeObserver) {
    let previousWidth = 0;
    new ResizeObserver(() => {const width = viewport.clientWidth;if(width!==previousWidth){previousWidth=width;measure();}}).observe(viewport);
  } else window.addEventListener('resize',measure);
  resetFields();render();
})();
