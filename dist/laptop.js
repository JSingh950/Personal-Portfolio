(() => {
  'use strict';
  const story = document.querySelector('.laptop-story');
  const stage = document.querySelector('.laptop-stage');
  const rig = document.querySelector('.laptop-rig');
  const lid = document.querySelector('.laptop-lid');
  const positioner = document.querySelector('.laptop-positioner');
  const display = document.querySelector('.screen-ui');
  const displayAnchor = document.createComment('Laptop screen position');
  display.before(displayAnchor);
  const mobileScreen = document.createElement('div');
  mobileScreen.className = 'mobile-screen';
  stage.append(mobileScreen);
  const tabs = [...document.querySelectorAll('[data-laptop-tab]')];
  const panels = [...document.querySelectorAll('.os-panel')];
  const chapterStarts = [.245, .40, .55, .70, .85];
  const chapterTitles = ['ABOUT / A FEW CONNECTIONS', 'WORK / IDEAS INTO IMPACT', 'EXPERIENCE / DIFFERENT ROOMS', 'BEYOND CODE / PEOPLE FIRST', 'CONNECT / WHAT COMES NEXT'];
  const chapterCaptions = ['Technical. Entrepreneurial. Human.', 'Curiosity, with something to show for it.', 'A growing set of perspectives.', 'Good work starts with good people.', 'The next chapter could start with you.'];
  const keyboard = document.querySelector('.keyboard');
  const keys = ['esc','◦','◦','◦','◦','◦','◦','◦','◦','◦','◦','◦','◦','⌽','`','1','2','3','4','5','6','7','8','9','0','−','=','⌫','tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\','caps','A','S','D','F','G','H','J','K','L',';','\'','↵','↵','⇧','Z','X','C','V','B','N','M',',','.','/','⇧','↑','↑','fn','ctrl','⌥','⌘','space','⌘','⌥','←','↓'];
  keys.forEach(key => { const el=document.createElement('span');el.textContent=key==='space'?'':key;if(key==='space')el.className='space-key';keyboard.append(el); });
  let active = -1, progress = 0, timeline, context, staticMode = true, resizeFrame;
  let manualUntilScroll = false;
  let lastScroll = window.scrollY;

  function selectTab(index, userInitiated = false) {
    if(index===active)return;
    const previousPanel=panels[active];
    const focusWasInPanel=previousPanel?.contains(document.activeElement);
    active=index;
    tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;panels[i].hidden=i!==index;});
    document.querySelector('#os-page-count').textContent=`0${index+1} / 05`;
    document.querySelector('#chapter-number').textContent=`0${index+1} / ${chapterTitles[index]}`;
    document.querySelector('#chapter-caption').textContent=chapterCaptions[index];
    story.dataset.activeTab=String(index);
    if(focusWasInPanel&&!userInitiated)tabs[index].focus({preventScroll:true});
  }
  function syncContent(value) {
    progress=value;
    story.dataset.scrollProgress=value.toFixed(3);
    const ready=staticMode||value>=.22;
    story.classList.toggle('is-screen-ready',ready);
    display.inert=!ready;
    document.querySelector('.open-laptop').tabIndex=ready?-1:0;
    document.querySelector('#story-percent').textContent=`${Math.round(value*100).toString().padStart(2,'0')}%`;
    document.querySelector('#story-scroll-label').textContent=value<.22?'SCROLL TO UNFOLD':value>.94?'KEEP GOING / THE FULL STORY':'SCROLL TO EXPLORE TABS';
    if(!manualUntilScroll){
      let index=0;chapterStarts.forEach((start,i)=>{if(value>=start)index=i;});selectTab(index);
    }
    if(!ready){document.querySelector('#chapter-number').textContent='00 / OPEN THE LAPTOP';document.querySelector('#chapter-caption').textContent='Good things start with curiosity.';}
    else if(active>=0){document.querySelector('#chapter-number').textContent=`0${active+1} / ${chapterTitles[active]}`;document.querySelector('#chapter-caption').textContent=chapterCaptions[active];}
  }
  function fitDevice() {
    const mobile=window.innerWidth<=700;
    const width=mobile?window.innerWidth-40:Math.min(window.innerWidth*.73,(window.innerHeight-210)*1.3,900);
    story.style.setProperty('--device-width',`${Math.max(250,width)}px`);
    return {mobile,width};
  }
  function configure() {
    const previousTab=Math.max(0,active);
    const oldInside=story.getBoundingClientRect().top<=0&&story.getBoundingClientRect().bottom>100;
    context?.revert(); timeline=undefined;
    staticMode=document.body.classList.contains('motion-paused')||!window.gsap||!window.ScrollTrigger;
    const {mobile,width}=fitDevice();
    if(mobile)mobileScreen.append(display);else displayAnchor.after(display);
    story.classList.toggle('is-animated',!staticMode);
    manualUntilScroll=false;
    if(staticMode){
      display.inert=false;
      if(window.gsap){gsap.set(rig,{rotationX:-12,rotationY:0,rotationZ:0});gsap.set(lid,{rotationX:8});gsap.set(positioner,{xPercent:-50,yPercent:-50,x:0,y:-30,scale:1,autoAlpha:mobile?0:1});gsap.set('.screen-power',{autoAlpha:0});gsap.set(mobileScreen,{autoAlpha:mobile?1:0,y:0,scale:1});}
      syncContent(chapterStarts[previousTab]);selectTab(previousTab);
      if(oldInside&&window.scrollY>story.offsetTop)jumpTo(story.offsetTop);
      window.ScrollTrigger?.refresh();return;
    }
    gsap.registerPlugin(ScrollTrigger);
    context=gsap.context(()=>{
      const x=mobile?0:window.innerWidth*.16;
      const y=mobile?70:-width*.30;
      gsap.set(positioner,{xPercent:-50,yPercent:-50,x,y,scale:mobile ? .84 : .87,autoAlpha:1});
      gsap.set(mobileScreen,{autoAlpha:0,y:35,scale:.94});
      gsap.set(rig,{rotationX:mobile?-27:-27,rotationY:mobile?-15:-25,rotationZ:mobile?-5:-7});
      gsap.set(lid,{rotationX:-88});
      gsap.set('.screen-power',{autoAlpha:1});
      gsap.set('.story-topline',{autoAlpha:0});
      const state={p:0};
      timeline=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{id:'laptop-unfold',trigger:story,start:'top top',end:'bottom bottom',scrub:.5,invalidateOnRefresh:true},onUpdate:()=>syncContent(state.p)});
      timeline.to(state,{p:1,duration:1},0)
        .to(lid,{rotationX:8,duration:.22,ease:'power1.inOut'},.015)
        .to(rig,{rotationX:-12,rotationY:0,rotationZ:0,duration:.22,ease:'power1.inOut'},.015)
        .to(positioner,{x:0,y:mobile?-15:-75,scale:1,duration:.22,ease:'power1.inOut'},.015)
        .to('.story-heading',{autoAlpha:0,y:-35,duration:.095},.025)
        .to('.story-topline',{autoAlpha:1,duration:.05},.14)
        .to('.screen-power',{autoAlpha:0,duration:.055},.18)
        .to('.story-progress i',{scaleX:1,duration:1},0);
      if(mobile)timeline.to(positioner,{autoAlpha:0,duration:.05},.205)
        .to(mobileScreen,{autoAlpha:1,y:0,scale:1,duration:.06,ease:'power1.out'},.215);
    },story);
    ScrollTrigger.refresh();syncContent(timeline.progress());
  }
  function jumpTo(top) {
    const root=document.documentElement;
    const previous=root.style.scrollBehavior;
    root.style.scrollBehavior='auto';
    window.scrollTo({top,behavior:'auto'});
    root.style.scrollBehavior=previous;
  }
  function goToTab(index, focus=false) {
    if(staticMode){selectTab(index,true);if(focus)tabs[index].focus({preventScroll:true});return;}
    const trigger=timeline.scrollTrigger;
    const target=chapterStarts[index]+.025;
    // Jump to the correct point in the same scroll story; no competing animation.
    jumpTo(trigger.start+(trigger.end-trigger.start)*target);
    ScrollTrigger.update();timeline.progress(target);manualUntilScroll=true;lastScroll=window.scrollY;
    selectTab(index,true);syncContent(target);if(focus)tabs[index].focus({preventScroll:true});
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>goToTab(index));
    tab.addEventListener('keydown',event=>{
      let next=index;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;
      event.preventDefault();goToTab(next,true);
    });
  });
  document.querySelector('[data-open-laptop]').addEventListener('click',()=>goToTab(0,true));
  function onScroll(){if(Math.abs(window.scrollY-lastScroll)>3)manualUntilScroll=false;lastScroll=window.scrollY;}
  function onResize(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(configure);}
  window.addEventListener('scroll',onScroll,{passive:true});
  let lastWidth=window.innerWidth;
  function onWindowResize(){if(Math.abs(window.innerWidth-lastWidth)>2){lastWidth=window.innerWidth;onResize();}}
  window.addEventListener('resize',onWindowResize,{passive:true});
  window.addEventListener('motionchange',configure);
  selectTab(0);configure();
  document.fonts.ready.then(()=>window.ScrollTrigger?.refresh());
  window.addEventListener('pagehide',event=>{if(event.persisted)return;context?.revert();cancelAnimationFrame(resizeFrame);window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onWindowResize);window.removeEventListener('motionchange',configure);});
})();
