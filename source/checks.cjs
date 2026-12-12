"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const file = process.argv[2] || path.join(__dirname, "Drift-Line-v0.014.html");
const html = fs.readFileSync(file, "utf8");
const saved = new Map();
assert.ok(!/<(?:script|img|link)\b[^>]*(?:src|href)\s*=/i.test(html), "Game assets must be inline");

function launchGame() {
  const elements = new Map();
  const painted = {ships:0, text:[], vertices:[]};
  const drawing = new Proxy({
    closePath() { painted.ships++; },
    fillText(value) { painted.text.push(value); },
    setTransform(...values) { painted.transform = values; },
    clearRect(...bounds) { painted.clear = {bounds,transform:painted.transform}; },
    fillRect() { painted.dotTransform = painted.transform; },
    moveTo(x,y) { painted.vertices.push([x,y]); },
    lineTo(x,y) { painted.vertices.push([x,y]); }
  }, {get: (target,key) => target[key] ?? (() => {})});
  function element() {
    return {
      hidden:false, clientWidth:1000, clientHeight:500,
      style:{setProperty(key,value) { this[key] = value; }}, classList:{toggle() {}}, events:{},
      getContext:() => drawing, querySelector:() => canvas,
      children:[],
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      focus() {},
      setAttribute(key,value) { this.attributes[key] = value; },
      remove() { this.removed = true; },
      attributes:{},
      addEventListener(type, handler) { this.events[type] = handler; },
      getBoundingClientRect:() => ({left:0,top:0,width:1000,height:500}),
      setPointerCapture() { this.captured = true; },
      hasPointerCapture() { return this.captured; },
      releasePointerCapture() { this.captured = false; }
    };
  }
  const canvas = element();
  const context = vm.createContext({
    assert, painted, performance, window:{devicePixelRatio:1},
    requestAnimationFrame() {}, ResizeObserver:class {observe() {}},
    localStorage:{getItem:key => saved.get(key), setItem:(key,value) => saved.set(key,value)},
    document:{
      documentElement:{}, createElement:element, addEventListener() {},
      querySelectorAll:() => [],
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, element());
        return elements.get(id);
      }
    }
  });
  vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], context, {filename:file});
  return code => vm.runInContext(code, context);
}

const run = launchGame();
function check(label, code) {
  run("{\n" + code + "\n}");
  console.log("PASS " + label);
}

check("Launch, dispatch, capture, production, pause and restart", `
  assert.equal(phase, "ready");
  assert.ok(campaign.length >= 5);
  chooseStation(0);
  chooseStation(1);
  assert.equal(fleets[0].amount, 14);
  togglePause();
  assert.equal(phase, "paused");
  togglePause();
  assert.equal(phase, "running");
  for (let tick = 0; tick < 60; tick++) step(.05);
  assert.equal(nodes[1].owner, 1);
  assert.ok(nodes[1].ships > 7);
  get("restart").onclick();
  assert.equal(phase, "ready");
  assert.equal(nodes[1].owner, 0);
`);

check("Box selection and shared open-space destination", `
  start(2);
  const point = (clientX,clientY) => ({clientX,clientY,pointerId:1,button:0,isPrimary:true});
  map.events.pointerdown(point(90,90));
  map.events.pointermove(point(180,400));
  map.events.pointerup(point(180,400));
  assert.equal(selected.size, 2);
  let blocked = false;
  map.events.click({detail:1, stopImmediatePropagation(){blocked = true;}, preventDefault(){}});
  assert.ok(blocked);
  assert.equal(fleets.length, 0);
  map.onclick(point(500,250));
  assert.equal(fleets.length, 2);
  assert.ok(fleets.every(fleet => fleet.target.x === 50 && fleet.target.openSpace));
`);

check("Crossing fleets collide between updates; survivors capture with remaining ships", `
  start(0);
  const attack = {...nodes[1],x:80,y:12,ships:5};
  launch({x:20,y:12}, attack, 18, 1);
  launch({x:80,y:12}, {x:20,y:12,openSpace:true}, 11, 2);
  step(2);
  assert.equal(fleets.length, 1);
  assert.equal(fleets[0].amount, 7);
  assert.equal(fleets[0].target, attack);
  step(1);
  assert.equal(attack.owner, 1);
  assert.equal(attack.ships, 2);
`);

check("Equal fleets destroy each other; friendly fleets and opposing near misses pass", `
  start(0);
  launch({x:20,y:12}, {x:80,y:12,openSpace:true}, 8, 1);
  launch({x:80,y:12}, {x:20,y:12,openSpace:true}, 8, 2);
  selected.add(fleets[0]);
  step(2);
  assert.equal(fleets.length, 0);
  assert.equal(selected.size, 0);
  launch({x:20,y:12}, {x:80,y:12,openSpace:true}, 8, 1);
  launch({x:80,y:12}, {x:20,y:12,openSpace:true}, 8, 1);
  launch({x:80,y:15}, {x:20,y:15,openSpace:true}, 8, 2);
  step(2);
  assert.deepEqual(Array.from(fleets, fleet => fleet.amount), [8,8,8]);
`);

check("Parked survivors hold position; destroyed parked fleets lose markers and selection", `
  start(0);
  const location = {x:50,y:12,openSpace:true};
  arrive({target:location,owner:1,amount:10});
  const group = parked[0];
  launch({x:30,y:12}, {x:70,y:12,openSpace:true}, 4, 2);
  step(1);
  assert.equal(parked[0], group);
  assert.equal(group.ships, 6);
  assert.equal(group.x, 50);
  assert.equal(fleets.length, 0);
  selected.add(group);
  launch({x:30,y:12}, {x:70,y:12,openSpace:true}, 9, 2);
  step(1);
  assert.equal(parked.length, 0);
  assert.equal(group.button.removed, true);
  assert.equal(selected.size, 0);
  assert.equal(fleets[0].amount, 3);
`);

check("Station arrivals use station combat and completing a mission unlocks the next", `
  start(0);
  const rivalStation = nodes[4];
  launch({x:rivalStation.x-1,y:rivalStation.y}, rivalStation, 30, 1);
  launch(rivalStation, nodes[3], 2, 2);
  step(.08);
  assert.equal(rivalStation.owner, 1);
  assert.equal(Math.floor(rivalStation.ships), 18);
  assert.equal(fleets[0].amount, 2);
  for (let tick = 0; tick < 30 && phase !== "finished"; tick++) step(.05);
  assert.equal(phase, "finished");
  assert.equal(completed, 1);
  assert.equal(localStorage.getItem("driftline.campaign"), "1");
  get("overlay-action").onclick();
  assert.equal(missionIndex, 1);
`);

launchGame()('assert.equal(missionIndex, 1); assert.equal(completed, 1);');
console.log("PASS Campaign unlock reloads through the existing storage key");

if (html.includes("Driftline v0.002") || /function drawShips\(/.test(html)) {
  check("One marker per ship at desktop and mobile sizes, without numeric ship labels", `
    start(4);
    launch({x:40,y:12}, {x:60,y:12,openSpace:true}, 13, 1);
    arrive({target:{x:47,y:80,openSpace:true},owner:1,amount:21});
    const stationary = [...nodes,...parked];
    const total = stationary.reduce((sum,group) => sum + Math.floor(group.ships), 13);
    for (const [viewportWidth,viewportHeight] of [[1280,680],[390,640],[320,420]]) {
      map.clientWidth = viewportWidth;
      map.clientHeight = viewportHeight;
      painted.ships = 0;
      resize();
      assert.equal(canvas.width, viewportWidth);
      assert.equal(canvas.height, viewportHeight);
      assert.equal(painted.ships, total);
      assert.equal(painted.text.length, 0);
      for (const group of stationary) {
        const [x,y] = coordinates(group);
        const radius = formation(Math.floor(group.ships)).size / 2;
        assert.ok(x-radius >= 0 && x+radius <= viewportWidth);
        assert.ok(y-radius >= 0 && y+radius <= viewportHeight);
        assert.equal(group.button.textContent, undefined);
        assert.doesNotMatch(group.button.attributes["aria-label"], /\\d+ ships?/);
      }
    }
    assert.ok(formation(90).size > formation(20).size);
    launch({x:60,y:12}, {x:40,y:12,openSpace:true}, 3, 2);
    step(.6);
    painted.ships = 0;
    draw();
    const defenders = stationary.reduce((sum,group) => sum + Math.floor(group.ships), 0);
    assert.equal(painted.ships, defenders + 10);
  `);
}

if (/function drawOrbit\(/.test(html)) {
  const compactSwarms = /\.node::before/.test(html);
  check("Stationed ships clear planet outlines at desktop and mobile sizes", `
    start(4);
    for (const [w,h] of [[1280,680],[390,640],[320,420],[640,220]]) {
      map.clientWidth = w;
      map.clientHeight = h;
      resize();
      for (const node of nodes) {
        const [x,y] = coordinates(node);
        const ships = node.ships;
        node.ships = 99;
        painted.vertices.length = 0;
        drawOrbit(node);
        assert.equal(painted.vertices.length, 99*4);
        for (const [px,py] of painted.vertices) {
          assert.ok(Math.hypot(px-x,py-y) > (${compactSwarms} ? (node.hub ? 14 : 7) : (node.hub ? 27 : 22))*planetScale);
          assert.ok(px >= 0 && px <= w && py >= 0 && py <= h);
        }
        node.ships = ships;
      }
    }
  `);
  check("Orbits animate, freeze when paused, and resume from the same phase", `
    start(0);
    const node = nodes[0];
    const snapshot = () => {
      painted.vertices.length = 0;
      drawOrbit(node);
      return JSON.stringify(painted.vertices);
    };
    const initial = snapshot();
    frame(lastFrame+80);
    assert.notEqual(snapshot(), initial);
    chooseStation(0);
    chooseStation(1);
    frame(lastFrame+80);
    togglePause();
    const paused = snapshot();
    const frozenTime = orbitTime;
    frame(lastFrame+10000);
    assert.equal(snapshot(), paused);
    assert.equal(orbitTime, frozenTime);
    togglePause();
    assert.equal(snapshot(), paused);
    frame(lastFrame+80);
    assert.notEqual(snapshot(), paused);
    assert.ok(Math.abs(orbitTime-frozenTime-.08) < .00001);
  `);
  if (compactSwarms) {
    check("Swarm ships use compact, uneven orbits", `
      start(4);
      map.clientWidth = 1280;
      map.clientHeight = 680;
      resize();
      for (const node of nodes) {
        const [x,y] = coordinates(node);
        painted.vertices.length = 0;
        drawOrbit(node);
        const tips = painted.vertices.filter((_,index) => index % 4 === 0);
        const distances = tips.map(([px,py]) => Math.hypot(px-x,py-y));
        assert.equal(tips.length, node.ships);
        assert.ok(Math.max(...distances) < 26 + 7*((node.tier ?? 1)-1));
        assert.ok(Math.max(...distances)-Math.min(...distances) > 1);
      }
    `);
  }
}

if (/function drawSwarm\(/.test(html)) {
  check("Production and dispatch preserve the positions of remaining stationed ships", `
    start(0);
    const node = nodes[0];
    const orbit = () => {
      painted.vertices.length = 0;
      drawOrbit(node);
      return painted.vertices.slice();
    };
    node.ships = 23.99;
    phase = "running";
    const beforeGrowth = orbit();
    step(.05);
    const afterGrowth = orbit();
    assert.equal(afterGrowth.length, 24*4);
    assert.deepEqual(afterGrowth.slice(0,beforeGrowth.length), beforeGrowth);
    chooseStation(0);
    chooseStation(1);
    const afterDispatch = orbit();
    assert.equal(afterDispatch.length, 12*4);
    assert.deepEqual(afterDispatch, afterGrowth.slice(0,afterDispatch.length));
  `);

  check("Moving ships form a loose swarm through launch, pause and redirection", `
    start(0);
    chooseStation(0);
    chooseStation(1);
    const fleet = fleets[0];
    const swarm = (count) => {
      painted.vertices.length = 0;
      draw();
      return painted.vertices.slice(-count*4);
    };
    const tips = (vertices) => vertices.filter((_,index) => index % 4 === 0);
    const assertLoose = (vertices, count) => {
      const ships = tips(vertices);
      assert.equal(ships.length, count);
      assert.equal(new Set(ships.map(([x]) => x.toFixed(4))).size, count);
      assert.equal(new Set(ships.map(([,y]) => y.toFixed(4))).size, count);
    };
    assertLoose(swarm(fleet.amount),fleet.amount);
    frame(lastFrame+80);
    togglePause();
    const paused = swarm(fleet.amount);
    const timeRemaining = fleet.remaining;
    frame(lastFrame+10000);
    assert.equal(fleet.remaining,timeRemaining);
    assert.deepEqual(swarm(fleet.amount),paused);
    togglePause();
    frame(lastFrame+80);
    assert.notDeepEqual(swarm(fleet.amount),paused);
    selected.add(fleet);
    chooseStation(2);
    assert.equal(fleets.length,1);
    assert.equal(fleets[0].amount,fleet.amount);
    assert.equal(fleets[0].target,nodes[2]);
    assertLoose(swarm(fleet.amount),fleet.amount);
  `);
}

if (/const gameplaySpeed\b/.test(html)) {
  check("Gameplay runs at one fifth speed while orbits and controls retain their timing", `
    start(0);
    const near = (actual, expected) => assert.ok(Math.abs(actual-expected) < .000001);
    const elapse = seconds => {
      for (let i = 0; i < seconds*50; i++) frame(lastFrame+20);
    };
    elapse(1);
    near(orbitTime,1);
    near(nodes[0].ships,28);
    chooseStation(0);
    assert.ok(selected.has(nodes[0]));
    chooseStation(1);
    assert.equal(phase,"running");
    assert.equal(fleets.length,1);
    assert.equal(fleets[0].amount,14);
    const fleet = fleets[0];
    const rivalTime = aiClock;
    elapse(5);
    assert.equal(nodes[1].owner,0);
    near(fleet.remaining,fleet.duration-1);
    near(nodes[0].ships,15);
    near(aiClock,rivalTime-1);
    near(orbitTime,6);
    togglePause();
    assert.equal(phase,"paused");
    const remaining = fleet.remaining;
    elapse(2);
    near(fleet.remaining,remaining);
    near(aiClock,rivalTime-1);
    near(orbitTime,6);
    togglePause();
    elapse(5);
    assert.equal(nodes[1].owner,1);
    near(orbitTime,11);
  `);
}

if (/const upgradeThresholds\b/.test(html)) {
  check("Production and reinforcement earn permanent upgrades for both sides", `
    start(0);
    const home = nodes[0];
    const rival = nodes[4];
    home.ships = 29;
    step(1);
    assert.equal(home.ships,30);
    assert.equal(home.tier,2);
    assert.equal(productionRate(home),2);
    assert.equal(home.button.style["--planet-core"],"28px");
    arrive({target:home,owner:1,amount:25});
    assert.equal(home.tier,3);
    assert.equal(productionRate(home),3);
    assert.equal(home.button.style["--planet-core"],"42px");
    home.ships = 77;
    step(1);
    assert.equal(home.ships,80);
    assert.equal(home.tier,4);
    assert.equal(productionRate(home),4);
    assert.equal(home.button.style["--planet-core"],"56px");
    arrive({target:rival,owner:2,amount:80-rival.ships});
    assert.equal(rival.tier,4);
    share = 1;
    chooseStation(0);
    chooseStation(1);
    assert.equal(home.ships,0);
    assert.equal(home.tier,4);
    step(.25);
    assert.equal(home.ships,1);
    arrive({target:home,owner:2,amount:20});
    assert.equal(home.owner,2);
    assert.equal(home.ships,19);
    assert.equal(home.tier,1);
    assert.equal(home.button.style["--planet-core"],"14px");
    step(1);
    assert.equal(home.ships,20);
    assert.equal(home.tier,1);
  `);

  check("Hub bonuses multiply every tier, and the production cap still applies", `
    start(1);
    const hub = nodes[0];
    assert.equal(hub.tier,2);
    assert.equal(productionRate(hub),4);
    arrive({target:hub,owner:1,amount:23});
    assert.equal(hub.tier,3);
    assert.equal(productionRate(hub),6);
    arrive({target:hub,owner:1,amount:25});
    assert.equal(hub.tier,4);
    assert.equal(productionRate(hub),8);
    hub.ships = 97;
    step(.5);
    assert.equal(hub.ships,99);
    assert.equal(hub.tier,4);
    arrive({target:hub,owner:2,amount:100});
    assert.equal(productionRate(hub),2);
    assert.equal(hub.tier,1);
  `);

  check("Quadruple planets and their orbiting ships fit desktop and mobile map bounds", `
    start(4);
    for (const [w,h] of [[1280,680],[390,640],[320,420],[640,220]]) {
      map.clientWidth = w;
      map.clientHeight = h;
      resize();
      for (const planet of nodes) {
        setPlanetTier(planet,4);
        planet.ships = 99;
        const [x,y] = coordinates(planet);
        painted.vertices.length = 0;
        drawOrbit(planet);
        assert.equal(painted.vertices.length,99*4);
        for (const [px,py] of painted.vertices) {
          assert.ok(Math.hypot(px-x,py-y) > (planet.hub ? 35 : 28)*planetScale);
          assert.ok(px >= 0 && px <= w && py >= 0 && py <= h);
        }
      }
    }
  `);
}

if (/<select id="speed">/.test(html)) {
  const options = html.match(/<select id="speed">([\s\S]*?)<\/select>/)[1];
  assert.deepEqual(
    [...options.matchAll(/<option value="([^"]+)"( selected)?>([^<]+)<\/option>/g)]
      .map(([,value,selected,label]) => [value,Boolean(selected),label]),
    [["1",true,"1×"],["1.5",false,"1.5×"],["2",false,"2×"],["2.5",false,"2.5×"]]
  );
  check("Speed selector scales live gameplay, preserves orbit timing, and survives mission changes", `
    start(0);
    assert.equal(speedMultiplier,1);
    const near = (actual,expected) => assert.ok(Math.abs(actual-expected) < .000001);
    const selectSpeed = multiplier => {
      const selector = get("speed");
      selector.value = String(multiplier);
      selector.onchange({currentTarget:selector});
    };
    const elapse = () => {
      for (let tick = 0; tick < 50; tick++) frame(lastFrame+20);
    };
    chooseStation(0);
    chooseStation(3);
    const fleet = fleets[0];
    for (const multiplier of [1,1.5,2,2.5]) {
      selectSpeed(multiplier);
      const ships = nodes[0].ships;
      const remaining = fleet.remaining;
      const decisionTime = aiClock;
      const orbit = orbitTime;
      elapse();
      near(nodes[0].ships-ships,.2*multiplier);
      near(remaining-fleet.remaining,.2*multiplier);
      near(decisionTime-aiClock,.2*multiplier);
      near(orbitTime-orbit,1);
    }
    togglePause();
    const frozen = fleet.remaining;
    const frozenOrbit = orbitTime;
    selectSpeed(1.5);
    elapse();
    near(fleet.remaining,frozen);
    near(orbitTime,frozenOrbit);
    togglePause();
    elapse();
    near(frozen-fleet.remaining,.3);
    get("restart").onclick();
    assert.equal(speedMultiplier,1.5);
    start(1);
    assert.equal(speedMultiplier,1.5);
    assert.equal(get("speed").value,"1.5");
  `);
}

if (/id="map-world"/.test(html)) {
  check("Wheel zoom anchors to the pointer, right-drag pans, and Fit map resets the view", `
    start(2);
    map.clientWidth = 1000;
    map.clientHeight = 500;
    resize();
    const anchor = [250,200];
    const wheel = deltaY => map.events.wheel({clientX:anchor[0],clientY:anchor[1],deltaMode:0,deltaY,preventDefault() {}});
    wheel(-320*Math.log(2));
    assert.ok(Math.abs(view.zoom-2) < 1e-9);
    assert.deepEqual(toWorld(anchor),anchor);
    const right = (clientX,clientY) => ({clientX,clientY,pointerId:8,pointerType:"mouse",button:2,preventDefault() {}});
    map.events.pointerdown(right(300,220));
    map.events.pointermove(right(260,200));
    map.events.pointerup(right(260,200));
    assert.equal(view.x,-290);
    assert.equal(view.y,-220);
    assert.equal(world.style.transform,"translate(-290px,-220px) scale(2)");
    wheel(-2000);
    assert.equal(view.zoom,3);
    wheel(2000);
    assert.equal(view.zoom,1);
    assert.equal(view.x,0);
    assert.equal(view.y,0);
    setView(3,-10000,-10000);
    assert.equal(view.x,-2000);
    assert.equal(view.y,-1000);
    get("fit-map").onclick();
    assert.equal(view.zoom,1);
    assert.equal(view.x,0);
    assert.equal(view.y,0);
  `);

  check("Zoomed station clicks, box selection and point orders use map coordinates", `
    start(2);
    setView(1.5,-100,-125);
    const visible = ([x,y]) => [x*view.zoom+view.x,y*view.zoom+view.y];
    const pointer = ([clientX,clientY]) => ({clientX,clientY,pointerId:1,button:0,isPrimary:true,pointerType:"mouse"});
    nodes[0].button.onclick({stopPropagation() {}});
    assert.ok(selected.has(nodes[0]));
    nodes[2].button.onclick({stopPropagation() {}});
    assert.equal(fleets[0].target,nodes[2]);
    const first = visible(coordinates(nodes[0]));
    const second = visible(coordinates(nodes[1]));
    const a = pointer([first[0]-30,first[1]-30]);
    const b = pointer([second[0]+30,second[1]+30]);
    map.events.pointerdown(a);
    map.events.pointermove(b);
    map.events.pointerup(b);
    assert.ok(selected.has(nodes[0]) && selected.has(nodes[1]));
    const order = pointer(visible([350,220]));
    map.events.pointerdown(order);
    map.events.pointerup(order);
    map.onclick(order);
    assert.deepEqual(Array.from(fleets.slice(-2),fleet => [fleet.target.x,fleet.target.y]),[[35,44],[35,44]]);
  `);

  check("Pinch and two-finger panning work at mobile width without issuing a move order", `
    start(0);
    map.clientWidth = 390;
    map.clientHeight = 640;
    resize();
    map.getBoundingClientRect = () => ({left:0,top:0,width:390,height:640});
    chooseStation(0);
    const touch = (pointerId,clientX,clientY) => ({pointerId,clientX,clientY,isPrimary:pointerId===1,pointerType:"touch",button:0});
    map.events.pointerdown(touch(1,150,300));
    map.events.pointerdown(touch(2,240,300));
    map.events.pointermove(touch(1,105,300));
    map.events.pointermove(touch(2,285,300));
    assert.ok(Math.abs(view.zoom-2) < 1e-9);
    const previousY = view.y;
    map.events.pointermove(touch(1,105,330));
    map.events.pointermove(touch(2,285,330));
    assert.ok(Math.abs(view.zoom-2) < 1e-9);
    assert.ok(Math.abs(view.y-previousY-30) < 1e-9);
    map.events.pointerup(touch(2,285,330));
    map.events.pointerup(touch(1,105,330));
    let suppressed = false;
    map.events.click({detail:1,stopImmediatePropagation(){suppressed = true},preventDefault() {}});
    assert.ok(suppressed);
    assert.equal(fleets.length,0);
    assert.ok(selected.has(nodes[0]));
    assert.equal(touches.size,0);
  `);
}

if (/function resizeCanvas\(/.test(html)) {
  assert.match(html,/<div id="map-world"><\/div><canvas aria-hidden="true"><\/canvas>/);
  check("Ships and dots render directly at display resolution through 3× zoom", `
    start(0);
    for (const [w,h,dpr] of [[1280,680,1],[390,640,2],[320,500,3]]) {
      map.clientWidth = w;
      map.clientHeight = h;
      window.devicePixelRatio = dpr;
      resize();
      for (const zoom of [1,1.5,3]) {
        setView(zoom,-w*(zoom-1)/4,-h*(zoom-1)/3);
        painted.ships = 0;
        draw();
        assert.equal(canvas.width,w*dpr);
        assert.equal(canvas.height,h*dpr);
        assert.deepEqual(Array.from(painted.clear.bounds),[0,0,w*dpr,h*dpr]);
        assert.deepEqual(Array.from(painted.clear.transform),[1,0,0,1,0,0]);
        const transform = [dpr*zoom,0,0,dpr*zoom,dpr*view.x,dpr*view.y];
        assert.deepEqual(Array.from(painted.dotTransform),transform);
        assert.deepEqual(Array.from(painted.transform),transform);
        assert.equal(painted.ships,nodes.reduce((total,node) => total+Math.floor(node.ships),0));
      }
    }
    window.devicePixelRatio = 2;
    draw();
    assert.equal(canvas.width,640);
    assert.equal(canvas.height,1000);
    assert.equal(view.zoom,3);
    assert.equal(painted.transform[0],6);
  `);
}

if (/<select id="difficulty"/.test(html)) {
  assert.match(html,/<option value="easy" selected>Easy<\/option>\s*<option value="normal">Normal<\/option>\s*<option value="hard">Hard<\/option>/);
  check("Difficulty applies on mission start or restart and stays independent of speed", `
    start(0);
    assert.equal(difficulty,difficulties.easy);
    chooseStation(0);
    chooseStation(1);
    get("difficulty").onchange({currentTarget:{value:"hard"}});
    get("speed").onchange({currentTarget:{value:"2.5"}});
    assert.equal(difficulty,difficulties.easy);
    assert.equal(speedMultiplier,2.5);
    get("restart").onclick();
    assert.equal(difficulty,difficulties.hard);
    assert.equal(speedMultiplier,2.5);
    get("difficulty").onchange({currentTarget:{value:"normal"}});
    get("speed").onchange({currentTarget:{value:"1"}});
    assert.equal(difficulty,difficulties.hard);
    start(1);
    assert.equal(difficulty,difficulties.normal);
    assert.equal(speedMultiplier,1);
  `);

  check("Easy and Normal delay attacks and send smaller fleets while neutral expansion stays active", `
    const sample = (level,neutralShips) => {
      get("difficulty").onchange({currentTarget:{value:level}});
      start(0);
      const [player,neutral,,,rival] = nodes;
      nodes = [player,neutral,rival];
      Object.assign(player,{x:55,y:50,ships:0});
      Object.assign(neutral,{x:60,y:50,ships:neutralShips});
      Object.assign(rival,{x:50,y:50,ships:60});
      const orders = [];
      for (let turn = 0; turn < 6; turn++) {
        rivalMove();
        const fleet = fleets[0];
        orders.push(fleet ? [fleet.target.owner,fleet.amount] : null);
        fleets = [];
        rival.ships = 60;
      }
      return JSON.stringify(orders);
    };
    assert.equal(sample("easy",90),JSON.stringify([null,null,[1,30],null,null,[1,30]]));
    assert.equal(sample("normal",90),JSON.stringify([null,[1,37],null,[1,37],null,[1,37]]));
    assert.equal(sample("hard",90),JSON.stringify(Array(6).fill([1,43])));
    assert.equal(JSON.parse(sample("easy",5))[0][0],0);
    assert.equal(JSON.parse(sample("normal",5))[0][0],0);
  `);

  check("Hard reproduces v0.010's opening rival orders in all five missions", `
    get("difficulty").onchange({currentTarget:{value:"hard"}});
    const orders = [];
    for (let index = 0; index < 5; index++) {
      start(index);
      rivalMove();
      orders.push(fleets.map(fleet => [fleet.target.id,fleet.amount]));
    }
    assert.equal(JSON.stringify(orders),"[[[1,8]],[[5,12]],[[3,11]],[[2,12]],[[5,15]]]");
  `);
}

if (/function earnedTier\(/.test(html)) {
  check("Captures immediately replace the old tier with the tier earned by surviving ships", `
    for (const [owner,targetIndex] of [[1,4],[2,0],[1,2]]) {
      for (const [survivors,tier] of [[1,1],[29,1],[30,2],[54,2],[55,3],[79,3],[80,4],[95,4]]) {
        start(0);
        const target = nodes[targetIndex];
        target.ships = 9.75;
        if (target.owner) setPlanetTier(target,4);
        arrive({target,owner,amount:9+survivors});
        assert.equal(target.owner,owner);
        assert.equal(target.ships,survivors);
        assert.equal(target.tier,tier);
        assert.equal(productionRate(target),tier);
        assert.equal(target.button.style["--planet-core"],14*tier+"px");
      }
    }
  `);

  check("A captured hub produces at its new tier and retains it after dispatch", `
    start(0);
    const hub = nodes[1];
    setPlanetTier(hub,4);
    hub.owner = 2;
    hub.ships = 20;
    launch(nodes[0],hub,75,1);
    fleets[0].remaining = .03;
    step(.05);
    assert.equal(hub.owner,1);
    assert.equal(hub.ships,55);
    assert.equal(hub.tier,3);
    assert.equal(productionRate(hub),6);
    step(.5);
    assert.equal(hub.ships,58);
    share = 1;
    chooseStation(1);
    chooseStation(2);
    assert.equal(hub.ships,0);
    assert.equal(hub.tier,3);
  `);
}

if (/firstShip:Math.floor/.test(html)) {
  check("Station launches preserve the orbit positions at dispatch and peel away in stages", `
    start(0);
    const source = nodes[0];
    painted.vertices.length = 0;
    drawOrbit(source);
    const before = painted.vertices.slice();
    chooseStation(0);
    chooseStation(3);
    const fleet = fleets[0];
    const shape = () => {
      painted.vertices.length = 0;
      drawSwarm(fleet);
      return JSON.stringify(painted.vertices);
    };
    assert.equal(shape(),JSON.stringify(before.slice(-fleet.amount*4)));
    for (let index = 0; index < 15; index++) frame(lastFrame+16);
    const inFlight = JSON.parse(shape());
    painted.vertices.length = 0;
    drawOrbit({...source,ships:28});
    const currentOrbit = painted.vertices.slice(-fleet.amount*4);
    const shipsStillInOrbit = inFlight.filter((point,index) => index%4===0 &&
      JSON.stringify(point)===JSON.stringify(currentOrbit[index])).length;
    assert.ok(shipsStillInOrbit > 0 && shipsStillInOrbit < fleet.amount);
    const paused = shape();
    togglePause();
    frame(lastFrame+1500);
    assert.equal(shape(),paused);
    togglePause();
    frame(lastFrame+16);
    assert.notEqual(shape(),paused);
  `);

  check("Launch visuals finish on short trips at every speed without changing arrival or combat", `
    const traverse = (multiplier,animate) => {
      start(0);
      share = .5;
      get("speed").onchange({currentTarget:{value:String(multiplier)}});
      chooseStation(0);
      dispatch({x:20,y:50,openSpace:true});
      const fleet = fleets[0];
      assert.ok(fleet.duration <= .26);
      launch({x:22,y:50},{x:17,y:50,openSpace:true},3,2);
      if (!animate) fleet.departure = null;
      const shape = () => {
        painted.vertices.length = 0;
        drawSwarm(fleet);
        return JSON.stringify(painted.vertices);
      };
      let finishedBeforeArrival = false;
      for (let frames = 1; frames <= 80; frames++) {
        frame(lastFrame+16);
        if (fleets.includes(fleet) && animate && fleet.remaining <= .34*fleet.duration) {
          const animated = shape();
          const departure = fleet.departure;
          fleet.departure = null;
          assert.equal(animated,shape());
          fleet.departure = departure;
          finishedBeforeArrival = true;
        }
        if (!fleets.includes(fleet)) {
          if (animate) assert.ok(finishedBeforeArrival);
          assert.equal(parked[0].ships,11);
          return frames;
        }
      }
      assert.fail("Fleet did not reach its destination");
    };
    for (const multiplier of [1,1.5,2,2.5]) {
      assert.equal(traverse(multiplier,true),traverse(multiplier,false));
    }
  `);
}

if (/function buildMission\(/.test(html)) {
  check("All 50 maps have valid, distinct starting layouts and the finale has three rivals", `
    assert.equal(campaign.length,50);
    assert.deepEqual(Array.from(campaign.slice(0,5),mission=>mission.name),
      ["Quiet Reach","Glass Narrows","Two Horizons","The Long Arc","Umbra Gate"]);
    assert.equal(new Set(campaign.map(mission=>mission.name)).size,50);
    assert.equal(new Set(campaign.map(mission=>JSON.stringify(mission.nodes))).size,50);
    for (const [index,mission] of campaign.entries()) {
      const owners = new Set(mission.nodes.map(node=>node[2]));
      assert.ok(owners.has(0) && owners.has(1) && owners.has(2));
      assert.ok([...owners].every(owner=>Number.isInteger(owner) && owner>=0 && owner<=4));
      assert.equal(new Set(mission.nodes.map(([x,y])=>x+","+y)).size,mission.nodes.length);
      assert.ok(mission.nodes.every(([x,y,owner,ships])=>
        x>=9 && x<=91 && y>=10 && y<=90 && Number.isInteger(ships) && ships>0));
      if (index>=5) {
        assert.deepEqual(mission,buildMission(...expansion[index-5],index-5));
        if (index>5) assert.ok(mission.nodes.length>=campaign[index-1].nodes.length);
      }
    }
    start(49);
    assert.equal(nodes.length,28);
    assert.deepEqual(Array.from(rivalOwners),[2,3,4]);
    assert.equal(get("azure-legend").hidden,false);
    assert.equal(get("gold-legend").hidden,false);
    for (const [w,h] of [[1280,680],[320,420],[640,220]]) {
      map.clientWidth = w;
      map.clientHeight = h;
      resize();
      for (const node of nodes) {
        const [x,y] = coordinates(node);
        const radius = 22*planetScale;
        assert.ok(x-radius>=0 && x+radius<=w && y-radius>=0 && y+radius<=h);
      }
    }
  `);

  check("Independent rivals attack each other and victory waits for the last rival", `
    get("difficulty").onchange({currentTarget:{value:"easy"}});
    start(49);
    const [player,coral,azure,gold] = nodes;
    nodes = [player,coral,azure,gold];
    Object.assign(player,{x:12,y:86,ships:50});
    Object.assign(coral,{x:35,y:48,ships:3});
    Object.assign(azure,{x:40,y:48,ships:50});
    Object.assign(gold,{x:88,y:89,ships:90});
    rivalMove(3);
    assert.equal(fleets[0].owner,3);
    assert.equal(fleets[0].target,coral);
    arrive(fleets[0]);
    assert.equal(coral.owner,3);
    fleets = [];
    launch({x:25,y:5},{x:75,y:5,openSpace:true},12,2);
    launch({x:75,y:5},{x:25,y:5,openSpace:true},7,4);
    resolveInterceptions(2);
    assert.equal(fleets.length,1);
    assert.equal(fleets[0].owner,2);
    assert.equal(fleets[0].amount,5);
    fleets = [];
    coral.owner = azure.owner = 1;
    phase = "running";
    step(.05);
    assert.equal(phase,"running");
    launch(gold,player,5,4);
    gold.owner = 1;
    step(.05);
    assert.equal(phase,"running");
    fleets = [];
    step(.05);
    assert.equal(phase,"finished");
    assert.equal(get("overlay-detail").textContent,"All 50 sectors are clear.");
  `);

  saved.set("driftline.campaign","5");
  const migratedGame = launchGame();
  migratedGame(`{
    assert.equal(completed,5);
    assert.equal(missionIndex,5);
    const menu = get("missions");
    assert.equal(menu.children.length,50);
    assert.equal(menu.children[5].disabled,false);
    assert.equal(menu.children[6].disabled,true);
    menu.children[6].onclick();
    assert.equal(missionIndex,5);
    finish(true);
    assert.equal(localStorage.getItem("driftline.campaign"),"6");
    assert.equal(menu.children[6].disabled,false);
    assert.equal(menu.children[7].disabled,true);
    menu.children[0].onclick();
    finish(true);
    assert.equal(localStorage.getItem("driftline.campaign"),"6");
  }`);
  launchGame()('assert.equal(missionIndex,6); assert.equal(completed,6);');
  console.log("PASS Five-mission saves carry forward and unlock exactly one mission per win");

  check("An automated pilot can win all 50 missions on Easy", `
    get("difficulty").onchange({currentTarget:{value:"easy"}});
    for (let index = 0; index < campaign.length; index++) {
      start(index);
      phase = "running";
      for (let tick = 0; tick < 2200 && phase === "running"; tick++) {
        if (tick%10 === 0) {
          for (const source of nodes) {
            if (source.owner !== 1 || source.ships < 12) continue;
            const amount = Math.floor(source.ships)-(source.tier === 1 && source.hub ? 6 : 3);
            const targets = nodes.filter(target=>target.owner !== 1 &&
              !fleets.some(fleet=>fleet.owner === 1 && fleet.target === target))
              .map(target=>{
                const distance = Math.hypot(source.x-target.x,source.y-target.y);
                const defenders = target.ships+(target.owner ? productionRate(target)*distance/20 : 0);
                return {target,score:22+(target.hub ? 9 : 0)-distance/2-defenders*.25,
                  needed:Math.floor(defenders)+2};
              })
              .filter(choice=>choice.needed<=amount)
              .sort((a,b)=>b.score-a.score);
            if (targets.length) send(source,targets[0].target,targets[0].needed);
          }
        }
        step(.1);
      }
      assert.equal(phase,"finished",campaign[index].name+" did not finish");
      assert.notEqual(get("overlay-title").textContent,"Fleet lost",campaign[index].name+" was lost");
    }
  `);
}

check("Drag box over an enemy station previews the attack and keeps the selection", `
  start(0);
  chooseStation(0);
  assert.ok(selected.has(nodes[0]));
  const point = (clientX,clientY) => ({clientX,clientY,pointerId:1,button:0,isPrimary:true});
  const [tx,ty] = coordinates(nodes[1]);
  map.events.pointerdown(point(tx-30,ty-30));
  map.events.pointermove(point(tx+30,ty+30));
  map.events.pointerup(point(tx+30,ty+30));
  assert.equal(fleets.length, 0);
  assert.ok(selected.has(nodes[0]));
  assert.match(get("hint").textContent, /Preview/);
`);

check("Hovering an enemy station with a selection shows the preview", `
  start(0);
  chooseStation(0);
  nodes[1].button.onmouseenter();
  assert.match(get("hint").textContent, /Preview/);
  assert.equal(fleets.length, 0);
  assert.ok(selected.has(nodes[0]));
`);

check("Scout drag with no selection reports the garrison and break-even", `
  start(0);
  assert.equal(selected.size, 0);
  const point = (clientX,clientY) => ({clientX,clientY,pointerId:1,button:0,isPrimary:true});
  const [tx,ty] = coordinates(nodes[1]);
  map.events.pointerdown(point(tx-30,ty-30));
  map.events.pointermove(point(tx+30,ty+30));
  map.events.pointerup(point(tx+30,ty+30));
  assert.equal(selected.size, 0);
  assert.equal(fleets.length, 0);
  assert.match(get("hint").textContent, /Scout/);
  assert.ok(get("hint").textContent.includes(String(Math.floor(nodes[1].ships))));
`);

check("Empty drag over open space still clears the selection", `
  start(0);
  chooseStation(0);
  assert.equal(selected.size, 1);
  let spot = null;
  for (let gx = 4; gx <= 96 && !spot; gx += 4) {
    for (let gy = 4; gy <= 96 && !spot; gy += 4) {
      if (nodes.every(node => Math.hypot(node.x-gx,node.y-gy) > 9)) spot = [gx,gy];
    }
  }
  assert.ok(spot, "no open spot found");
  const point = (clientX,clientY) => ({clientX,clientY,pointerId:1,button:0,isPrimary:true});
  const ax = (spot[0]-3) * width / 100, ay = (spot[1]-3) * height / 100;
  const bx = (spot[0]+3) * width / 100, by = (spot[1]+3) * height / 100;
  map.events.pointerdown(point(ax,ay));
  map.events.pointermove(point(bx,by));
  map.events.pointerup(point(bx,by));
  assert.equal(selected.size, 0);
`);

check("Preview projection matches the real arrival, with and without production", `
  start(0);
  aiClock = 9999;
  nodes[0].ships = 40;
  nodes[1].ships = 10;
  chooseStation(0);
  let projection = projectAttack(nodes[1]);
  assert.equal(projection.total, 20);
  assert.equal(projection.captured, true);
  assert.equal(projection.survivors, 10);
  chooseStation(1);
  assert.equal(fleets.length, 1);
  for (let tick = 0; tick < 400 && fleets.length; tick++) step(.05);
  assert.equal(nodes[1].owner, 1);
  assert.equal(Math.floor(nodes[1].ships), 10);
  const rival = nodes[4];
  assert.equal(rival.owner, 2);
  rival.ships = 20.5;
  rival.hub = false;
  setPlanetTier(rival, 2);
  nodes[0].ships = 100;
  chooseStation(0);
  projection = projectAttack(rival);
  assert.equal(projection.total, 50);
  assert.equal(projection.captured, true);
  assert.equal(projection.survivors, 23);
  chooseStation(4);
  assert.equal(fleets.length, 1);
  for (let tick = 0; tick < 800 && fleets.length; tick++) step(.05);
  assert.equal(rival.owner, 1);
  assert.equal(Math.floor(rival.ships), 23);
`);

check("Selecting your own station shows its tier and production rate", `
  start(0);
  chooseStation(0);
  const text = get("hint").textContent;
  assert.match(text, /Your station 1/);
  assert.ok(text.includes(Math.floor(nodes[0].ships) + " ships"));
  assert.ok(text.includes("tier " + nodes[0].tier));
  assert.ok(text.includes("builds " + productionRate(nodes[0]) + "/s"));
`);

check("Hovering your own station shows its stats without selecting it", `
  start(0);
  nodes[0].button.onmouseenter();
  assert.match(get("hint").textContent, /Your station 1/);
  assert.equal(selected.size, 0);
`);

check("Selecting a fleet in flight shows its size, destination and ETA", `
  start(0);
  chooseStation(0);
  chooseStation(1);
  assert.equal(fleets.length, 1);
  select(fleets[0]);
  const text = get("hint").textContent;
  assert.ok(text.includes("Fleet — " + fleets[0].amount + " ships"));
  assert.ok(text.includes("Neutral station 2"));
  assert.match(text, /arrives in ~/);
`);

check("Selecting a parked fleet reports its size and full-send rule", `
  start(0);
  chooseStation(0);
  const point = (clientX,clientY) => ({clientX,clientY,pointerId:1,button:0,isPrimary:true});
  map.onclick(point(500,250));
  assert.equal(fleets.length, 1);
  for (let tick = 0; tick < 400 && fleets.length; tick++) step(.05);
  assert.equal(parked.length, 1);
  select(parked[0]);
  const text = get("hint").textContent;
  assert.match(text, /Parked fleet in open space/);
  assert.ok(text.includes(Math.floor(parked[0].ships) + " ships"));
  assert.ok(text.includes("sends in full"));
`);

check("Multi-select summary totals ships and the send share", `
  start(2);
  const mine = nodes.filter(node => node.owner === 1);
  assert.equal(mine.length, 2);
  const pts = mine.map(node => coordinates(node));
  const point = (clientX,clientY) => ({clientX,clientY,pointerId:1,button:0,isPrimary:true});
  const ax = Math.min(pts[0][0],pts[1][0]) - 20, ay = Math.min(pts[0][1],pts[1][1]) - 20;
  const bx = Math.max(pts[0][0],pts[1][0]) + 20, by = Math.max(pts[0][1],pts[1][1]) + 20;
  map.events.pointerdown(point(ax,ay));
  map.events.pointermove(point(bx,by));
  map.events.pointerup(point(bx,by));
  assert.equal(selected.size, 2);
  let total = 0, sending = 0;
  for (const source of selected) {
    const n = Math.floor(source.ships);
    total += n; sending += Math.floor(n * share);
  }
  const text = get("hint").textContent;
  assert.ok(text.includes("2 selected"));
  assert.ok(text.includes(total + " ships total"));
  assert.ok(text.includes("that's " + sending + " ships"));
`);

check("Route mode builds a chain, leaves a garrison, and captures the final stop", `
  start(0);
  aiClock = 9999;
  nodes[0].ships = 60;
  chooseStation(0);
  get("route").onclick();
  assert.equal(routeMode, true);
  chooseStation(1);
  chooseStation(3);
  assert.equal(routeDraft.length, 2);
  assert.equal(fleets.length, 0);
  get("route").onclick();
  assert.equal(routeMode, false);
  assert.equal(fleets.length, 1);
  assert.equal(fleets[0].target, nodes[1]);
  assert.equal(fleets[0].route[0], nodes[3]);
  for (let tick = 0; tick < 600 && nodes[1].owner !== 1; tick++) step(.05);
  assert.equal(nodes[1].owner, 1);
  assert.equal(Math.floor(nodes[1].ships), 1);
  for (let tick = 0; tick < 600 && fleets.length; tick++) step(.05);
  assert.equal(nodes[3].owner, 1);
  assert.equal(Math.floor(nodes[3].ships), 12);
`);

check("A looping route keeps cycling after the last stop", `
  start(0);
  aiClock = 9999;
  nodes[0].ships = 80;
  chooseStation(0);
  get("loop").onclick();
  assert.equal(loopMode, true);
  get("route").onclick();
  chooseStation(1);
  chooseStation(3);
  get("route").onclick();
  assert.equal(fleets.length, 1);
  assert.equal(fleets[0].loop, true);
  for (let tick = 0; tick < 1200; tick++) step(.05);
  assert.equal(nodes[1].owner, 1);
  assert.equal(nodes[3].owner, 1);
  assert.ok(fleets.some(fleet => fleet.owner === 1 && fleet.loop), "looping fleet still active");
  assert.equal(phase, "running");
`);

check("A route passes through your own station without depositing", `
  start(0);
  aiClock = 9999;
  chooseStation(0);
  chooseStation(1);
  for (let tick = 0; tick < 400 && fleets.length; tick++) step(.05);
  assert.equal(nodes[1].owner, 1);
  nodes[1].ships = 99;
  nodes[0].ships = 60;
  chooseStation(0);
  get("route").onclick();
  chooseStation(1);
  chooseStation(3);
  get("route").onclick();
  assert.equal(fleets.length, 1);
  for (let tick = 0; tick < 1200 && fleets.length; tick++) step(.05);
  assert.equal(nodes[3].owner, 1);
  assert.equal(Math.floor(nodes[1].ships), 99);
`);

check("Leaving route mode without a launch clears the draft and sends nothing", `
  start(0);
  chooseStation(0);
  get("route").onclick();
  chooseStation(1);
  assert.equal(routeDraft.length, 1);
  setSelection([]);
  get("route").onclick();
  assert.equal(routeMode, false);
  assert.equal(routeDraft.length, 0);
  assert.equal(fleets.length, 0);
`);

check("Fullscreen is requested only when the game is top-level, never when embedded", `
  start(0);
  window.self = {};
  window.top = {};
  fullscreenAttempted = false;
  chooseStation(0);
  chooseStation(1);
  assert.ok(fleets.length >= 1);
  assert.equal(fullscreenAttempted, false);
  window.self = window.top;
  fullscreenAttempted = false;
  chooseStation(0);
  chooseStation(1);
  assert.equal(fullscreenAttempted, true);
  window.self = undefined;
  window.top = undefined;
`);
