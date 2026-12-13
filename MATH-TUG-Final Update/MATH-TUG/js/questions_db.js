/* MATH-TUG question bank.
 * Every question is: { id, stage, competency, difficulty, type ('mc' | 'num'),
 * text, choices, answer, unit, explanation[], formula, diagram }.
 * π is taken as 3.14 throughout.
 *
 * To add your own question, copy one line below. The helpers are:
 *   N(stage, level, competency, 'mc'|'num', text, answer, unit, [3 wrong answers], [steps], diagram, formula)
 *   T(stage, level, competency, text, correctChoice, [3 wrong choices], [steps], diagram, formula)
 * stage: warmup | discovery | concept | mastery | final
 * level: E (easy) | A (average) | H (difficult);  competency: 1 | 2 | 3
 */
(function (root) {
  'use strict';

  var STAGES = {
    warmup:    { name: 'Warm-Up Pull',     phase: 'Activity / Engage',        time: '3–5 minutes', goal: 'Activating prior knowledge' },
    discovery: { name: 'Discovery Tug',    phase: 'Analysis / Explore',       time: '10 minutes',  goal: 'Conceptual understanding' },
    concept:   { name: 'Concept Clash',    phase: 'Abstraction / Explain',    time: '10 minutes',  goal: 'Reinforcing formulas and reasoning' },
    mastery:   { name: 'Mastery Showdown', phase: 'Application / Elaborate',  time: '10 minutes',  goal: 'Solving complex problems' },
    final:     { name: 'Final Sprint',     phase: 'Assessment / Evaluate',    time: '10 minutes',  goal: 'Summative assessment and accuracy tracking' }
  };
  var COMPETENCIES = {
    1: 'Area of a Circle',
    2: 'Area of Composite Figures',
    3: 'Circumference and Area Problem Solving'
  };
  var LEVELS = { E: 'Easy', A: 'Average', H: 'Difficult' };

  var FORMULA = {
    circle: 'A = πr²   (π ≈ 3.14,  r = d ÷ 2)',
    circ: 'C = 2πr   or   C = πd',
    composite: 'Total area = sum of the parts (or whole − cut-out)',
    both: 'C = πd = 2πr      A = πr²'
  };

  var list = [];
  var counters = {};

  function nextId(stage, level, comp) {
    var key = stage.slice(0, 2).toUpperCase() + '-' + level + '-C' + comp;
    counters[key] = (counters[key] || 0) + 1;
    return key + '-' + ('0' + counters[key]).slice(-2);
  }

  function fmt(v) {
    var r = Math.round(v * 100) / 100;
    var s = Number.isInteger(r) ? String(r) : r.toFixed(2);
    var p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return p.join('.');
  }
  function withUnit(v, unit) {
    if (unit === '₱') return '₱' + fmt(v);
    return unit ? fmt(v) + ' ' + unit : fmt(v);
  }

  /* A one-line working is expanded into formula, substitution and calculation. */
  function inSteps(steps, formula) {
    if (steps.length !== 1) return steps;
    var parts = steps[0].split(' = ');
    if (parts.length < 3) return steps;
    return ['Write the formula: ' + formula,
      'Substitute the values: ' + parts.slice(0, -1).join(' = '),
      'Calculate: ' + parts[0] + ' = ' + parts[parts.length - 1]];
  }
  /* A circle whose circumference or area is given shows that value on the diagram. */
  function labelGiven(text, d) {
    if (!d || d.t !== 'circle' || d.r !== 'r') return d;
    var m = /(circumference|area)\D{0,20}?([\d.]+) (cm²|m²|cm|m)(?![a-z²])/i.exec(text);
    if (m) d.note = (m[1].toLowerCase() === 'area' ? 'A = ' : 'C = ') + m[2] + ' ' + m[3];
    return d;
  }

  function push(stage, level, comp, o) {
    o.explanation = inSteps(o.explanation, o.formula);
    o.diagram = labelGiven(o.text, o.diagram);
    o.id = nextId(stage, level, comp);
    o.stage = stage;
    o.difficulty = LEVELS[level];
    o.competency = comp;
    list.push(o);
  }

  function N(stage, level, comp, type, text, answer, unit, wrong, steps, diagram, formula) {
    var value = Math.round(answer * 100) / 100;
    push(stage, level, comp, {
      type: type, text: text, unit: unit, answer: value,
      answerText: withUnit(value, unit),
      choices: [withUnit(value, unit)].concat(wrong.map(function (w) { return withUnit(w, unit); })),
      explanation: steps, diagram: diagram || null,
      formula: formula || (comp === 1 ? FORMULA.circle : comp === 2 ? FORMULA.composite : FORMULA.both)
    });
  }

  function T(stage, level, comp, text, right, wrong, steps, diagram, formula) {
    push(stage, level, comp, {
      type: 'mc', text: text, unit: '', answer: right, answerText: right,
      choices: [right].concat(wrong),
      explanation: steps, diagram: diagram || null,
      formula: formula || (comp === 1 ? FORMULA.circle : comp === 2 ? FORMULA.composite : FORMULA.both)
    });
  }

  function circ(r, u) { return { t: 'circle', r: r, u: u || 'cm' }; }
  function diam(d, u) { return { t: 'circle', d: d, u: u || 'cm' }; }

  /* ===================== WARM-UP PULL ===================== */
  // Easy — circle
  N('warmup','E',1,'mc','What is the area of the circle?',78.5,'cm²',[31.4,15.7,25],
    ['A = πr²','A = 3.14 × 5 × 5','A = 3.14 × 25 = 78.50 cm²'],circ(5));
  T('warmup','E',1,'Which formula gives the area of a circle?','A = πr²',['A = 2πr','A = πd','A = r²'],
    ['Area measures the surface inside the circle.','Multiply π by the radius squared: A = πr².'],circ('r',''));
  N('warmup','E',1,'num','A circle has a diameter of 12 cm. What is its radius?',6,'cm',[24,12,3],
    ['The radius is half of the diameter.','r = d ÷ 2 = 12 ÷ 2 = 6 cm'],diam(12),'r = d ÷ 2');
  // Easy — composite basics
  N('warmup','E',2,'mc','Find the area of the rectangle.',48,'cm²',[28,14,24],
    ['A = length × width','A = 8 × 6 = 48 cm²'],{t:'rect',w:8,h:6,u:'cm'},'Area of rectangle = l × w');
  N('warmup','E',2,'num','Find the area of the triangle.',30,'cm²',[60,22,16],
    ['A = ½ × base × height','A = ½ × 10 × 6 = 30 cm²'],{t:'triangle',b:10,h:6,u:'cm'},'Area of triangle = ½ × b × h');
  T('warmup','E',2,'Which two shapes make up this figure?','Square and triangle',['Rectangle and semicircle','Two triangles','Circle and square'],
    ['The bottom part has four equal sides: a square.','The top part has three sides: a triangle.'],{t:'square_tri',s:6,th:4,u:'cm'});
  // Easy — circumference
  N('warmup','E',3,'mc','Find the circumference of the circle.',31.4,'cm',[78.5,15.7,10],
    ['C = πd','C = 3.14 × 10 = 31.40 cm'],diam(10),FORMULA.circ);
  T('warmup','E',3,'What do you call the distance around a circle?','Circumference',['Area','Radius','Diameter'],
    ['The distance around a circle is its circumference.','Area is the space inside.'],circ('r',''),FORMULA.circ);
  N('warmup','E',3,'num','A circle has a radius of 3 m. What is its circumference?',18.84,'m',[9.42,28.26,6],
    ['C = 2πr','C = 2 × 3.14 × 3 = 18.84 m'],circ(3,'m'),FORMULA.circ);

  // Average
  N('warmup','A',1,'mc','Find the area of a circle with a radius of 7 cm.',153.86,'cm²',[43.96,21.98,49],
    ['A = πr²','A = 3.14 × 7 × 7','A = 3.14 × 49 = 153.86 cm²'],circ(7));
  N('warmup','A',1,'num','A circular garden has a radius of 4 meters. What is its area?',50.24,'m²',[25.12,12.56,16],
    ['A = πr²','A = 3.14 × 4 × 4 = 50.24 m²'],circ(4,'m'));
  N('warmup','A',1,'mc','A round plate has a diameter of 20 cm. Find its area.',314,'cm²',[1256,62.8,628],
    ['r = 20 ÷ 2 = 10 cm','A = 3.14 × 10 × 10 = 314 cm²'],diam(20));
  N('warmup','A',2,'mc','Find the total area of the square and triangle.',48,'cm²',[60,36,42],
    ['Square: 6 × 6 = 36 cm²','Triangle: ½ × 6 × 4 = 12 cm²','Total: 36 + 12 = 48 cm²'],{t:'square_tri',s:6,th:4,u:'cm'});
  N('warmup','A',2,'num','Find the total area of the rectangle and triangle.',72,'cm²',[84,60,66],
    ['Rectangle: 10 × 6 = 60 cm²','Triangle: ½ × 6 × 4 = 12 cm²','Total: 60 + 12 = 72 cm²'],{t:'rect_tri',w:10,h:6,tb:4,u:'cm'});
  N('warmup','A',2,'mc','Find the area of the L-shaped figure.',68,'cm²',[80,36,92],
    ['Whole rectangle: 10 × 8 = 80 cm²','Cut-out: 4 × 3 = 12 cm²','Area: 80 − 12 = 68 cm²'],{t:'lshape',W:10,H:8,cw:4,ch:3,u:'cm'});
  N('warmup','A',3,'mc','A circular clock has a radius of 10 cm. What is the distance around it?',62.8,'cm',[31.4,314,20],
    ['Distance around = circumference','C = 2 × 3.14 × 10 = 62.80 cm'],circ(10),FORMULA.circ);
  N('warmup','A',3,'num','A round table has a diameter of 2 m. How long is a ribbon that goes once around its edge?',6.28,'m',[3.14,12.56,4],
    ['C = πd','C = 3.14 × 2 = 6.28 m'],diam(2,'m'),FORMULA.circ);
  T('warmup','A',3,'You want to put a fence around a circular pond. What should you compute?','Circumference',['Area','Radius only','Volume'],
    ['A fence goes around the edge.','The length around a circle is the circumference.'],circ('r',''),FORMULA.circ);

  // Difficult
  N('warmup','H',1,'num','Find the area of a circle with a diameter of 14 m.',153.86,'m²',[615.44,43.96,196],
    ['r = 14 ÷ 2 = 7 m','A = 3.14 × 7 × 7 = 153.86 m²'],diam(14,'m'));
  N('warmup','H',1,'mc','Find the area of the semicircle.',56.52,'cm²',[113.04,18.84,452.16],
    ['r = 12 ÷ 2 = 6 cm','Full circle: 3.14 × 6 × 6 = 113.04 cm²','Semicircle: 113.04 ÷ 2 = 56.52 cm²'],{t:'semicircle',d:12,u:'cm'});
  N('warmup','H',1,'num','A circular rug has a radius of 1.5 m. What is its area?',7.07,'m²',[9.42,4.71,28.26],
    ['A = 3.14 × 1.5 × 1.5','A = 3.14 × 2.25 = 7.065','Rounded to hundredths: 7.07 m²'],circ(1.5,'m'));
  N('warmup','H',2,'mc','Find the area of the rectangle with a semicircle.',159.25,'cm²',[198.5,120,139.25],
    ['Rectangle: 12 × 10 = 120 cm²','Semicircle radius = 10 ÷ 2 = 5 cm','Semicircle: ½ × 3.14 × 25 = 39.25 cm²','Total: 120 + 39.25 = 159.25 cm²'],{t:'rect_semi',w:12,h:10,u:'cm'});
  N('warmup','H',2,'num','Find the area of the house-shaped figure.',104,'m²',[128,80,92],
    ['Rectangle: 8 × 10 = 80 m²','Triangle: ½ × 8 × 6 = 24 m²','Total: 80 + 24 = 104 m²'],{t:'rect_tri_top',w:8,h:10,th:6,u:'m'});
  N('warmup','H',2,'mc','A square has a circle cut from it. Find the shaded area.',21.5,'cm²',[78.5,68.6,100],
    ['Square: 10 × 10 = 100 cm²','Circle: r = 5, A = 3.14 × 25 = 78.50 cm²','Shaded: 100 − 78.50 = 21.50 cm²'],{t:'square_circle',s:10,u:'cm'});
  N('warmup','H',3,'num','The circumference of a circle is 31.4 cm. What is its diameter?',10,'cm',[5,98.6,20],
    ['C = πd, so d = C ÷ π','d = 31.4 ÷ 3.14 = 10 cm'],circ('r',''),'d = C ÷ π');
  N('warmup','H',3,'mc','A bicycle wheel has a diameter of 70 cm. How far does it travel in 2 full turns?',439.6,'cm',[219.8,879.2,140],
    ['One turn = circumference = 3.14 × 70 = 219.80 cm','Two turns = 2 × 219.80 = 439.60 cm'],diam(70),FORMULA.circ);
  N('warmup','H',3,'num','A circle has a circumference of 62.8 m. What is its radius?',10,'m',[20,31.4,5],
    ['C = 2πr, so r = C ÷ (2π)','r = 62.8 ÷ 6.28 = 10 m'],circ('r',''),'r = C ÷ (2π)');

  /* ===================== DISCOVERY TUG ===================== */
  T('discovery','E',1,'The area of a circle is about how many times its radius × radius?','About 3.14 times',['About 2 times','About 6.28 times','Exactly 4 times'],
    ['A = π × (r × r)','So the area is about 3.14 “radius squares”.'],circ('r',''));
  T('discovery','E',1,'Which unit is used for the area of a circle with radius in cm?','square centimeters (cm²)',['centimeters (cm)','cubic centimeters (cm³)','degrees (°)'],
    ['Area counts unit squares that cover a surface.','So it uses square units: cm².'],circ('r',''));
  N('discovery','E',1,'mc','A circle has a radius of 2 cm. What is its area?',12.56,'cm²',[6.28,4,25.12],
    ['A = 3.14 × 2 × 2 = 12.56 cm²'],circ(2));
  T('discovery','E',2,'How can you find the area of this figure?','Add the rectangle and the semicircle',['Add all the side lengths','Multiply 12 × 8 only','Subtract the semicircle from the rectangle'],
    ['The semicircle is attached outside the rectangle.','So its area is added to the rectangle’s area.'],{t:'rect_semi',w:12,h:8,u:'cm'});
  T('discovery','E',2,'In this figure, what is the diameter of the semicircle?','8 cm',['12 cm','4 cm','20 cm'],
    ['The semicircle sits on the 8 cm side of the rectangle.','So its diameter is 8 cm.'],{t:'rect_semi',w:12,h:8,u:'cm'});
  T('discovery','E',2,'To find the area inside the square but outside the circle, what should you do?','Subtract the circle from the square',['Add the circle to the square','Divide the square by the circle','Add the four sides'],
    ['The circle is a hole inside the square.','Shaded area = square area − circle area.'],{t:'square_circle',s:8,u:'cm'});
  T('discovery','E',3,'A circle’s circumference is about how many times its diameter?','About 3.14 times',['About 2 times','About 6 times','Exactly 4 times'],
    ['C ÷ d = π ≈ 3.14 for every circle.'],diam('d',''),FORMULA.circ);
  T('discovery','E',3,'Which situation needs the AREA of a circle?','Covering a round floor with tiles',['Putting a border on a round table','Fencing a round garden','Measuring one turn of a wheel'],
    ['Tiles cover a surface, so you need area.','Borders, fences and wheel turns use circumference.'],circ('r',''));
  N('discovery','E',3,'num','The diameter of a coin is 3 cm. What is its circumference?',9.42,'cm',[7.07,18.84,6],
    ['C = πd = 3.14 × 3 = 9.42 cm'],diam(3),FORMULA.circ);

  T('discovery','A',1,'If the radius of a circle is doubled, what happens to its area?','It becomes 4 times as large',['It becomes 2 times as large','It stays the same','It becomes 8 times as large'],
    ['r = 3: A = 3.14 × 9 = 28.26','r = 6: A = 3.14 × 36 = 113.04','113.04 ÷ 28.26 = 4'],circ('r',''));
  T('discovery','A',1,'A circle is cut into many equal slices and rearranged into a near-rectangle. What is its length?','Half the circumference (πr)',['The whole circumference (2πr)','The diameter (2r)','The radius (r)'],
    ['Half of the slices point up and half point down.','Length ≈ ½ × 2πr = πr, height = r, so A = πr².'],circ('r',''));
  N('discovery','A',1,'mc','Circle P has radius 3 cm and circle Q has radius 5 cm. How much larger is the area of Q?',50.24,'cm²',[12.56,6.28,78.5],
    ['Q: 3.14 × 25 = 78.50 cm²','P: 3.14 × 9 = 28.26 cm²','Difference: 78.50 − 28.26 = 50.24 cm²'],null);
  N('discovery','A',2,'num','Find the total area of this figure.',57,'cm²',[69,45,63],
    ['Split it into a rectangle and a triangle.','Rectangle: 9 × 5 = 45 cm²','Triangle: ½ × 5 × 4.8 = 12 cm²','Total: 45 + 12 = 57 cm²'],{t:'rect_tri',w:9,h:5,tb:4.8,u:'cm'});
  N('discovery','A',2,'mc','A square of side 8 m has a triangle roof 5 m high. What is the total area?',84,'m²',[104,64,52],
    ['Square: 8 × 8 = 64 m²','Triangle: ½ × 8 × 5 = 20 m²','Total: 84 m²'],{t:'square_tri',s:8,th:5,u:'m'});
  T('discovery','A',2,'Which expression gives the area of this L-shaped figure?','(12 × 9) − (5 × 4)',['(12 × 9) + (5 × 4)','12 + 9 + 5 + 4','(12 × 4) − (9 × 5)'],
    ['Start with the whole 12 × 9 rectangle.','Take away the missing 5 × 4 corner.'],{t:'lshape',W:12,H:9,cw:5,ch:4,u:'cm'});
  T('discovery','A',3,'Wheel A has a bigger diameter than wheel B. In one full turn, which travels farther?','Wheel A',['Wheel B','Both travel the same','It cannot be known'],
    ['One turn covers one circumference.','C = πd, so a bigger diameter means a longer distance.'],null,FORMULA.circ);
  N('discovery','A',3,'num','A string 25.12 cm long is bent into a circle. What is the circle’s diameter?',8,'cm',[4,16,12.56],
    ['The string length is the circumference.','d = C ÷ π = 25.12 ÷ 3.14 = 8 cm'],circ('r',''),'d = C ÷ π');
  N('discovery','A',3,'mc','A circle has a radius of 6 m. If the radius is doubled, what is the new circumference?',75.36,'m',[37.68,452.16,150.72],
    ['New radius: 2 × 6 = 12 m','C = 2 × 3.14 × 12 = 75.36 m'],circ(6,'m'),FORMULA.circ);

  T('discovery','H',1,'A circle has area 78.5 cm². What is its radius?','5 cm',['25 cm','12.5 cm','10 cm'],
    ['r² = A ÷ π = 78.5 ÷ 3.14 = 25','r = 5 cm because 5 × 5 = 25'],circ('r',''));
  N('discovery','H',1,'num','A circle has a circumference of 18.84 cm. What is its area?',28.26,'cm²',[18.84,113.04,56.52],
    ['r = 18.84 ÷ (2 × 3.14) = 3 cm','A = 3.14 × 3 × 3 = 28.26 cm²'],circ('r',''));
  N('discovery','H',1,'mc','Two circles each have radius 5 cm. One large circle has radius 10 cm. How much more area has the large circle than the two small ones together?',157,'cm²',[0,235.5,314],
    ['Large: 3.14 × 100 = 314 cm²','Two small: 2 × 3.14 × 25 = 157 cm²','Difference: 314 − 157 = 157 cm²'],null);
  N('discovery','H',2,'mc','Find the area of the shape with two semicircle ends.',238.5,'m²',[317,160,199.25],
    ['The two semicircles make one circle with d = 10 m.','Circle: 3.14 × 25 = 78.50 m²','Rectangle: 16 × 10 = 160 m²','Total: 238.50 m²'],{t:'stadium',w:16,h:10,u:'m'});
  N('discovery','H',2,'num','A semicircle is cut out of the rectangle. Find the remaining area.',94.88,'cm²',[69.76,145.12,120],
    ['Rectangle: 15 × 8 = 120 cm²','Semicircle: r = 4, ½ × 3.14 × 16 = 25.12 cm²','Remaining: 120 − 25.12 = 94.88 cm²'],{t:'rect_semi_cut',w:15,h:8,u:'cm'});
  N('discovery','H',2,'mc','Find the area of the window shape.',50.13,'dm²',[64.26,36,43.07],
    ['Rectangle: 6 × 6 = 36 dm²','Semicircle: r = 3, ½ × 3.14 × 9 = 14.13 dm²','Total: 36 + 14.13 = 50.13 dm²'],{t:'rect_semi_top',w:6,h:6,u:'dm'});
  T('discovery','H',3,'If the diameter of a circle is tripled, what happens to its circumference?','It becomes 3 times as long',['It becomes 9 times as long','It becomes 6 times as long','It stays the same'],
    ['C = πd','Tripling d triples C. (Area would become 9 times as large.)'],diam('d',''),FORMULA.circ);
  N('discovery','H',3,'mc','A square has side 10 cm. A circle fits exactly inside it. How much longer is the square’s perimeter than the circumference?',8.6,'cm',[21.5,31.4,4.3],
    ['Perimeter: 4 × 10 = 40 cm','Circumference: 3.14 × 10 = 31.40 cm','Difference: 40 − 31.40 = 8.60 cm'],{t:'square_circle',s:10,u:'cm'},FORMULA.circ);
  N('discovery','H',3,'num','A wheel has a radius of 25 cm. How many full turns does it make to travel 1,570 cm?',10,'turns',[20,5,63],
    ['C = 2 × 3.14 × 25 = 157 cm','Turns = 1,570 ÷ 157 = 10'],circ(25),FORMULA.circ);

  /* ===================== CONCEPT CLASH ===================== */
  T('concept','E',1,'Which expression finds the area of a circle with radius 9 cm?','3.14 × 9 × 9',['2 × 3.14 × 9','3.14 × 9','3.14 × 18 × 18'],
    ['A = πr² = π × r × r = 3.14 × 9 × 9'],circ(9));
  N('concept','E',1,'num','Find the area of a circle with radius 10 m.',314,'m²',[62.8,31.4,100],
    ['A = 3.14 × 10 × 10 = 314 m²'],circ(10,'m'));
  N('concept','E',1,'mc','Find the area of a circle with radius 3 cm.',28.26,'cm²',[18.84,9.42,9],
    ['A = 3.14 × 3 × 3 = 28.26 cm²'],circ(3));
  T('concept','E',2,'Which formula gives the area of a semicircle?','½ × π × r²',['π × r²','½ × π × d','2 × π × r'],
    ['A semicircle is half of a circle.','Its area is half of πr².'],{t:'semicircle',d:10,u:'cm'},'Area of semicircle = ½πr²');
  N('concept','E',2,'mc','Find the area of the triangle.',27,'m²',[54,15,24],
    ['A = ½ × 9 × 6 = 27 m²'],{t:'triangle',b:9,h:6,u:'m'},'Area of triangle = ½ × b × h');
  N('concept','E',2,'num','Find the area of the square.',121,'cm²',[44,22,111],
    ['A = side × side = 11 × 11 = 121 cm²'],{t:'square',s:11,u:'cm'},'Area of square = s × s');
  T('concept','E',3,'Which formula finds the circumference when the diameter is given?','C = πd',['C = πr²','C = d²','C = π ÷ d'],
    ['Circumference is π times the diameter.'],diam('d',''),FORMULA.circ);
  N('concept','E',3,'mc','Find the circumference of a circle with radius 7 cm.',43.96,'cm',[153.86,21.98,14],
    ['C = 2 × 3.14 × 7 = 43.96 cm'],circ(7),FORMULA.circ);
  N('concept','E',3,'num','Find the circumference of a circle with diameter 5 m.',15.7,'m',[19.63,31.4,10],
    ['C = 3.14 × 5 = 15.70 m'],diam(5,'m'),FORMULA.circ);

  T('concept','A',1,'Ana wrote A = 3.14 × 8 for a circle with radius 4 cm. What was her mistake?','She doubled the radius instead of squaring it',['She should not use 3.14','She should have used the diameter squared','Nothing is wrong'],
    ['r² means r × r = 4 × 4 = 16, not 4 × 2 = 8.','Correct area: 3.14 × 16 = 50.24 cm²'],circ(4));
  N('concept','A',1,'mc','Find the area of a circle with diameter 18 cm.',254.34,'cm²',[1017.36,56.52,324],
    ['r = 18 ÷ 2 = 9 cm','A = 3.14 × 81 = 254.34 cm²'],diam(18));
  N('concept','A',1,'num','Find the area of a circle with radius 12 cm.',452.16,'cm²',[75.36,37.68,144],
    ['A = 3.14 × 144 = 452.16 cm²'],circ(12));
  N('concept','A',2,'mc','Find the area of the rectangle with a semicircle.',105.12,'cm²',[130.24,80,92.56],
    ['Rectangle: 10 × 8 = 80 cm²','Semicircle: r = 4, ½ × 3.14 × 16 = 25.12 cm²','Total: 105.12 cm²'],{t:'rect_semi',w:10,h:8,u:'cm'});
  T('concept','A',2,'Which expression gives the area of this figure?','(7 × 7) + (½ × 7 × 4)',['(7 × 7) + (7 × 4)','(7 × 4) + (½ × 7 × 7)','(7 × 7) − (½ × 7 × 4)'],
    ['Square: 7 × 7','Triangle: ½ × base 7 × height 4','Add them.'],{t:'square_tri',s:7,th:4,u:'cm'});
  N('concept','A',2,'num','A rectangle 14 m by 9 m has a 4 m by 3 m corner removed. Find the area.',114,'m²',[126,138,100],
    ['Whole: 14 × 9 = 126 m²','Removed: 4 × 3 = 12 m²','Area: 126 − 12 = 114 m²'],{t:'lshape',W:14,H:9,cw:4,ch:3,u:'m'});
  N('concept','A',3,'mc','How much fencing is needed for a circular garden with radius 5 m?',31.4,'m',[78.5,15.7,10],
    ['Fencing goes around the garden.','C = 2 × 3.14 × 5 = 31.40 m'],circ(5,'m'),FORMULA.circ);
  N('concept','A',3,'num','A circular playground has a diameter of 30 m. What is its area?',706.5,'m²',[2826,94.2,900],
    ['r = 15 m','A = 3.14 × 15 × 15 = 706.50 m²'],diam(30,'m'));
  T('concept','A',3,'A circle has radius 2 cm. Which statement is true about the NUMBERS for its area and circumference?','They are equal, but the units differ',['The area is twice as big','The circumference is twice as big','They have the same units'],
    ['A = 3.14 × 4 = 12.56 cm²','C = 2 × 3.14 × 2 = 12.56 cm','Same number, different units.'],circ(2),FORMULA.both);

  N('concept','H',1,'num','Find the area of a circle with radius 2.5 m.',19.63,'m²',[15.7,7.85,78.5],
    ['A = 3.14 × 2.5 × 2.5 = 3.14 × 6.25 = 19.625','Rounded to hundredths: 19.63 m²'],circ(2.5,'m'));
  N('concept','H',1,'mc','A circle’s circumference is 25.12 m. Find its area.',50.24,'m²',[200.96,25.12,100.48],
    ['r = 25.12 ÷ 6.28 = 4 m','A = 3.14 × 16 = 50.24 m²'],circ('r',''));
  N('concept','H',1,'num','A quarter of a circle has a radius of 8 cm. What is its area?',50.24,'cm²',[200.96,100.48,12.56],
    ['Full circle: 3.14 × 64 = 200.96 cm²','One quarter: 200.96 ÷ 4 = 50.24 cm²'],{t:'quarter',r:8,u:'cm'});
  N('concept','H',2,'mc','Find the shaded area (the square minus the circle).',42.14,'cm²',[153.86,152.04,196],
    ['Square: 14 × 14 = 196 cm²','Circle: 3.14 × 7 × 7 = 153.86 cm²','Shaded: 196 − 153.86 = 42.14 cm²'],{t:'square_circle',s:14,u:'cm'});
  N('concept','H',2,'num','Find the area of the shape with two semicircle ends.',146.24,'cm²',[196.48,96,121.12],
    ['Two semicircles = one circle with d = 8 cm, so r = 4 cm','Circle: 3.14 × 16 = 50.24 cm²','Rectangle: 12 × 8 = 96 cm²','Total: 146.24 cm²'],{t:'stadium',w:12,h:8,u:'cm'});
  N('concept','H',2,'mc','A circular pond of radius 3 m is inside a 12 m by 10 m lawn. Find the grass area.',91.74,'m²',[148.26,101.16,120],
    ['Lawn: 12 × 10 = 120 m²','Pond: 3.14 × 9 = 28.26 m²','Grass: 120 − 28.26 = 91.74 m²'],{t:'rect_hole',w:12,h:10,r:3,u:'m'});
  N('concept','H',3,'num','Fencing costs ₱50 per meter. How much is the fence for a circular garden with radius 7 m?',2198,'₱',[7693,1099,350],
    ['C = 2 × 3.14 × 7 = 43.96 m','Cost = 43.96 × 50 = ₱2,198'],circ(7,'m'),FORMULA.circ);
  N('concept','H',3,'mc','A circular table has a circumference of 314 cm. What is its area?',7850,'cm²',[31400,314,15700],
    ['r = 314 ÷ 6.28 = 50 cm','A = 3.14 × 50 × 50 = 7,850 cm²'],circ('r',''));
  N('concept','H',3,'num','A goat is tied to a post with a 5 m rope. What is the area of grass it can reach all around the post?',78.5,'m²',[31.4,25,157],
    ['The reachable region is a circle with r = 5 m.','A = 3.14 × 25 = 78.50 m²'],circ(5,'m'));

  /* ===================== MASTERY SHOWDOWN ===================== */
  N('mastery','E',1,'mc','A circular mat has a radius of 6 dm. What is its area?',113.04,'dm²',[37.68,18.84,36],
    ['A = 3.14 × 6 × 6 = 113.04 dm²'],circ(6,'dm'));
  N('mastery','E',1,'num','A round sticker has a diameter of 4 cm. What is its area?',12.56,'cm²',[50.24,25.12,16],
    ['r = 2 cm','A = 3.14 × 4 = 12.56 cm²'],diam(4));
  N('mastery','E',1,'mc','A sprinkler waters a circle with radius 8 m. What area gets watered?',200.96,'m²',[50.24,25.12,64],
    ['A = 3.14 × 8 × 8 = 200.96 m²'],circ(8,'m'));
  N('mastery','E',2,'num','A floor is 6 m by 4 m plus a 2 m by 2 m entrance. What is the total floor area?',28,'m²',[24,26,48],
    ['Main floor: 6 × 4 = 24 m²','Entrance: 2 × 2 = 4 m²','Total: 28 m²'],{t:'two_rect',w:6,h:4,w2:2,h2:2,u:'m'});
  N('mastery','E',2,'mc','A banner is a 10 dm by 4 dm rectangle with a triangle tip 3 dm long. What is its area?',46,'dm²',[52,40,43],
    ['Rectangle: 10 × 4 = 40 dm²','Triangle: ½ × 4 × 3 = 6 dm²','Total: 46 dm²'],{t:'rect_tri',w:10,h:4,tb:3,u:'dm'});
  N('mastery','E',2,'num','A gable wall is a square of side 4 m with a triangle 2 m high on top. Find its area.',20,'m²',[24,16,18],
    ['Square: 16 m²','Triangle: ½ × 4 × 2 = 4 m²','Total: 20 m²'],{t:'square_tri',s:4,th:2,u:'m'});
  N('mastery','E',3,'mc','A circular jogging path has a diameter of 100 m. How long is one lap?',314,'m',[7850,157,200],
    ['C = 3.14 × 100 = 314 m'],diam(100,'m'),FORMULA.circ);
  N('mastery','E',3,'num','Lace goes around a round placemat of radius 20 cm. How much lace is needed?',125.6,'cm',[62.8,1256,40],
    ['C = 2 × 3.14 × 20 = 125.60 cm'],circ(20),FORMULA.circ);
  N('mastery','E',3,'mc','A circular lid has a diameter of 8 cm. How long is the tape around its edge?',25.12,'cm',[50.24,12.56,16],
    ['C = 3.14 × 8 = 25.12 cm'],diam(8),FORMULA.circ);

  N('mastery','A',1,'num','A circular playground has a radius of 20 m. What is its area?',1256,'m²',[125.6,62.8,400],
    ['A = 3.14 × 20 × 20 = 1,256 m²'],circ(20,'m'));
  N('mastery','A',1,'mc','A pizza has a diameter of 30 cm. What is the area of half the pizza?',353.25,'cm²',[706.5,1413,47.1],
    ['r = 15 cm','Whole: 3.14 × 225 = 706.50 cm²','Half: 353.25 cm²'],{t:'semicircle',d:30,u:'cm'});
  N('mastery','A',1,'num','Grass costs ₱10 per square meter. What is the cost to cover a circle of radius 3 m?',282.6,'₱',[188.4,90,1130.4],
    ['A = 3.14 × 9 = 28.26 m²','Cost = 28.26 × 10 = ₱282.60'],circ(3,'m'));
  N('mastery','A',2,'mc','A stage is an 8 m by 6 m rectangle with a semicircle (diameter 6 m) at the front. What is its area?',62.13,'m²',[76.26,48,57.42],
    ['Rectangle: 8 × 6 = 48 m²','Semicircle: r = 3, ½ × 3.14 × 9 = 14.13 m²','Total: 62.13 m²'],{t:'rect_semi',w:8,h:6,u:'m'});
  N('mastery','A',2,'num','A floor is a 9 m square with a 3 m square cut from one corner. What is its area?',72,'m²',[90,78,81],
    ['Whole: 9 × 9 = 81 m²','Cut-out: 3 × 3 = 9 m²','Area: 72 m²'],{t:'lshape',W:9,H:9,cw:3,ch:3,u:'m'});
  N('mastery','A',2,'mc','A house wall is 12 m wide and 5 m tall with a triangular top 4 m high. Find its area.',84,'m²',[108,60,72],
    ['Rectangle: 12 × 5 = 60 m²','Triangle: ½ × 12 × 4 = 24 m²','Total: 84 m²'],{t:'rect_tri_top',w:12,h:5,th:4,u:'m'});
  N('mastery','A',3,'num','A circular garden of radius 10 m needs 3 rounds of wire around it. How many meters of wire are needed?',188.4,'m',[62.8,942,94.2],
    ['One round: 2 × 3.14 × 10 = 62.80 m','Three rounds: 3 × 62.80 = 188.40 m'],circ(10,'m'),FORMULA.circ);
  N('mastery','A',3,'mc','A tricycle wheel has diameter 50 cm. About how many meters does it roll in 10 turns?',15.7,'m',[1570,31.4,5],
    ['One turn: 3.14 × 50 = 157 cm','10 turns: 1,570 cm = 15.70 m'],diam(50),FORMULA.circ);
  N('mastery','A',3,'num','A round swimming pool has a circumference of 37.68 m. What is its diameter?',12,'m',[6,18.84,24],
    ['d = C ÷ π = 37.68 ÷ 3.14 = 12 m'],circ('r',''),'d = C ÷ π');

  N('mastery','H',1,'mc','A circular garden of radius 5 m has a 1 m wide path around it. What is the area of the path?',34.54,'m²',[3.14,113.04,31.4],
    ['Outer radius: 5 + 1 = 6 m','Outer: 3.14 × 36 = 113.04 m²','Inner: 3.14 × 25 = 78.50 m²','Path: 113.04 − 78.50 = 34.54 m²'],{t:'ring',r:5,w:1,u:'m',path:true});
  N('mastery','H',1,'num','A circle of radius 4 cm is cut from a circle of radius 10 cm. What area is left?',263.76,'cm²',[113.04,364.24,37.68],
    ['Large: 3.14 × 100 = 314 cm²','Small: 3.14 × 16 = 50.24 cm²','Left: 263.76 cm²'],{t:'ring',r:4,w:6,u:'cm'});
  N('mastery','H',1,'mc','Paint covers 10 m² per can. How many whole cans are needed for a circle with radius 4 m?',6,'cans',[5,3,13],
    ['A = 3.14 × 16 = 50.24 m²','50.24 ÷ 10 = 5.024','5 cans are not enough, so buy 6 cans.'],circ(4,'m'));
  N('mastery','H',2,'num','A running field is a 40 m by 20 m rectangle with a semicircle at each end. Find its area.',1114,'m²',[2056,800,957],
    ['Two semicircles = one circle, r = 10 m','Circle: 3.14 × 100 = 314 m²','Rectangle: 40 × 20 = 800 m²','Total: 1,114 m²'],{t:'stadium',w:40,h:20,u:'m'});
  N('mastery','H',2,'mc','Tiles cost ₱200 per m². Find the cost to tile this 5 m by 4 m room with a semicircle bay (diameter 4 m).',5256,'₱',[6512,4000,26.28],
    ['Rectangle: 5 × 4 = 20 m²','Semicircle: r = 2, ½ × 3.14 × 4 = 6.28 m²','Area: 26.28 m²','Cost: 26.28 × 200 = ₱5,256'],{t:'rect_semi',w:5,h:4,u:'m'});
  N('mastery','H',2,'num','A 20 m by 14 m court has a semicircle (diameter 14 m) cut from one end. What area remains?',203.07,'m²',[126.14,356.93,280],
    ['Rectangle: 20 × 14 = 280 m²','Semicircle: r = 7, ½ × 3.14 × 49 = 76.93 m²','Remaining: 203.07 m²'],{t:'rect_semi_cut',w:20,h:14,u:'m'});
  N('mastery','H',3,'mc','A wheel with radius 35 cm rolls 219.8 m. How many turns does it make?',100,'turns',[200,50,628],
    ['C = 2 × 3.14 × 35 = 219.8 cm = 2.198 m','Turns = 219.8 ÷ 2.198 = 100'],circ(35),FORMULA.circ);
  N('mastery','H',3,'num','Fencing is ₱120 per meter. A circular lot has diameter 25 m. What is the total cost?',9420,'₱',[18840,58875,3000],
    ['C = 3.14 × 25 = 78.5 m','Cost = 78.5 × 120 = ₱9,420'],diam(25,'m'),FORMULA.circ);
  N('mastery','H',3,'mc','A 62.8 m rope can form a circle or a square. How much more area does the circle enclose than the square?',67.51,'m²',[0,246.49,314],
    ['Circle: r = 62.8 ÷ 6.28 = 10 m, A = 314 m²','Square: side = 62.8 ÷ 4 = 15.7 m, A = 246.49 m²','Difference: 314 − 246.49 = 67.51 m²'],circ('r',''),FORMULA.both);

  /* ===================== FINAL SPRINT ===================== */
  N('final','E',1,'mc','Find the area of a circle with radius 1 m.',3.14,'m²',[6.28,1,9.86],
    ['A = 3.14 × 1 × 1 = 3.14 m²'],circ(1,'m'));
  N('final','E',1,'num','Find the area of a circle with radius 4 cm.',50.24,'cm²',[25.12,12.56,16],
    ['A = 3.14 × 16 = 50.24 cm²'],circ(4));
  N('final','E',1,'mc','Find the area of a circle with diameter 16 cm.',200.96,'cm²',[803.84,50.24,256],
    ['r = 8 cm','A = 3.14 × 64 = 200.96 cm²'],diam(16));
  N('final','E',2,'num','Find the area of the rectangle.',84,'m²',[38,19,96],
    ['A = 12 × 7 = 84 m²'],{t:'rect',w:12,h:7,u:'m'},'Area of rectangle = l × w');
  N('final','E',2,'mc','Find the area of the semicircle.',25.12,'cm²',[50.24,12.56,100.48],
    ['r = 4 cm','½ × 3.14 × 16 = 25.12 cm²'],{t:'semicircle',d:8,u:'cm'},'Area of semicircle = ½πr²');
  N('final','E',2,'num','Find the total area of the two rectangles.',44,'cm²',[40,48,24],
    ['Large: 8 × 5 = 40 cm²','Small: 2 × 2 = 4 cm²','Total: 44 cm²'],{t:'two_rect',w:8,h:5,w2:2,h2:2,u:'cm'});
  N('final','E',3,'mc','Find the circumference of a circle with radius 4 cm.',25.12,'cm',[50.24,12.56,8],
    ['C = 2 × 3.14 × 4 = 25.12 cm'],circ(4),FORMULA.circ);
  N('final','E',3,'num','Find the circumference of a circle with diameter 20 m.',62.8,'m',[314,31.4,40],
    ['C = 3.14 × 20 = 62.80 m'],diam(20,'m'),FORMULA.circ);
  N('final','E',3,'mc','A hoop has a diameter of 60 cm. What is the length around it?',188.4,'cm',[376.8,94.2,120],
    ['C = 3.14 × 60 = 188.40 cm'],diam(60),FORMULA.circ);

  N('final','A',1,'num','A circular mirror has a radius of 9 dm. What is its area?',254.34,'dm²',[56.52,28.26,81],
    ['A = 3.14 × 81 = 254.34 dm²'],circ(9,'dm'));
  N('final','A',1,'mc','A circular cake has a diameter of 24 cm. What is the area of its top?',452.16,'cm²',[1808.64,75.36,576],
    ['r = 12 cm','A = 3.14 × 144 = 452.16 cm²'],diam(24));
  N('final','A',1,'num','Find the area of a circle with radius 11 m.',379.94,'m²',[69.08,34.54,121],
    ['A = 3.14 × 121 = 379.94 m²'],circ(11,'m'));
  N('final','A',2,'mc','Find the total area of the square and triangle.',130,'cm²',[160,100,115],
    ['Square: 10 × 10 = 100 cm²','Triangle: ½ × 10 × 6 = 30 cm²','Total: 130 cm²'],{t:'square_tri',s:10,th:6,u:'cm'});
  N('final','A',2,'num','Find the area of the rectangle with a semicircle on top.',30.28,'m²',[36.56,24,27.14],
    ['Rectangle: 4 × 6 = 24 m²','Semicircle: r = 2, ½ × 3.14 × 4 = 6.28 m²','Total: 30.28 m²'],{t:'rect_semi_top',w:4,h:6,u:'m'});
  N('final','A',2,'mc','Find the area of the L-shaped figure.',108,'cm²',[132,90,120],
    ['Whole: 12 × 10 = 120 cm²','Cut-out: 3 × 4 = 12 cm²','Area: 108 cm²'],{t:'lshape',W:12,H:10,cw:3,ch:4,u:'cm'});
  N('final','A',3,'num','A fence goes around a circular flower bed of diameter 6 m. How long is the fence?',18.84,'m',[28.26,37.68,12],
    ['C = 3.14 × 6 = 18.84 m'],diam(6,'m'),FORMULA.circ);
  N('final','A',3,'mc','A circular basketball center circle has radius 1.8 m. What is its circumference, to the nearest hundredth?',11.3,'m',[10.17,5.65,22.61],
    ['C = 2 × 3.14 × 1.8 = 11.304 m','Rounded: 11.30 m'],circ(1.8,'m'),FORMULA.circ);
  N('final','A',3,'num','A circular tablecloth has radius 70 cm. How much fabric area does it have?',15386,'cm²',[439.6,219.8,4900],
    ['A = 3.14 × 4,900 = 15,386 cm²'],circ(70));

  N('final','H',1,'mc','The area of a circle is 314 cm². What is its circumference?',62.8,'cm',[31.4,100,314],
    ['r² = 314 ÷ 3.14 = 100, so r = 10 cm','C = 2 × 3.14 × 10 = 62.80 cm'],circ('r',''),FORMULA.both);
  N('final','H',1,'num','A circle of radius 6 cm is cut from a circle of radius 9 cm. What area is left?',141.3,'cm²',[28.26,367.38,18.84],
    ['Large: 3.14 × 81 = 254.34 cm²','Small: 3.14 × 36 = 113.04 cm²','Left: 141.30 cm²'],{t:'ring',r:6,w:3,u:'cm'});
  N('final','H',1,'mc','Three round coasters each have a diameter of 10 cm. What is their total area?',235.5,'cm²',[942,78.5,94.2],
    ['One: 3.14 × 25 = 78.50 cm²','Three: 235.50 cm²'],diam(10));
  N('final','H',2,'num','Find the shaded area (square minus circle).',86,'cm²',[314,337.2,400],
    ['Square: 20 × 20 = 400 cm²','Circle: 3.14 × 100 = 314 cm²','Shaded: 86 cm²'],{t:'square_circle',s:20,u:'cm'});
  N('final','H',2,'mc','Find the area of the shape with two semicircle ends.',88.26,'m²',[116.52,60,74.13],
    ['Two semicircles = one circle with d = 6 m, so r = 3 m','Circle: 3.14 × 9 = 28.26 m²','Rectangle: 10 × 6 = 60 m²','Total: 88.26 m²'],{t:'stadium',w:10,h:6,u:'m'});
  N('final','H',2,'num','A circle of radius 2 m is cut out of an 8 m by 6 m floor. Find the remaining area.',35.44,'m²',[60.56,41.72,48],
    ['Floor: 8 × 6 = 48 m²','Circle: 3.14 × 4 = 12.56 m²','Remaining: 35.44 m²'],{t:'rect_hole',w:8,h:6,r:2,u:'m'});
  N('final','H',3,'mc','A circular park of radius 50 m is walked around twice. How far is that?',628,'m',[314,15700,200],
    ['C = 2 × 3.14 × 50 = 314 m','Twice: 628 m'],circ(50,'m'),FORMULA.circ);
  N('final','H',3,'num','Edging costs ₱35 per meter. Find the cost of edging a round pond of radius 4 m.',879.2,'₱',[439.6,1758.4,280],
    ['C = 2 × 3.14 × 4 = 25.12 m','Cost = 25.12 × 35 = ₱879.20'],circ(4,'m'),FORMULA.circ);
  N('final','H',3,'mc','A wire shaped into a square of side 15.7 cm is reshaped into a circle. What is the circle’s radius?',10,'cm',[20,5,15.7],
    ['Wire length: 4 × 15.7 = 62.8 cm','r = 62.8 ÷ 6.28 = 10 cm'],{t:'square',s:15.7,u:'cm'},'C = 2πr');

  var api = { QUESTIONS: list, STAGES: STAGES, COMPETENCIES: COMPETENCIES, LEVELS: LEVELS, formatNumber: fmt, withUnit: withUnit };
  root.MT = root.MT || {};
  root.MT.bank = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
