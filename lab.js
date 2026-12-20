window.ChemLab = (() => {
  const $ = (id) => document.getElementById(id)
  function graph(data, cursor) {
    if (
      !Array.isArray(data?.points) ||
      data.points.length < 2 ||
      data.points.length > 600 ||
      !data.points.every(
        (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite),
      )
    )
      return ''
    const a = data.points,
      xs = a.map((p) => p[0]),
      ys = a.map((p) => p[1])
    const left = Math.min(...xs),
      bottom = Math.min(...ys),
      w = Math.max(...xs) - left || 1,
      h = Math.max(...ys) - bottom || 1
    const X = (x) => 72 + (420 * (x - left)) / w,
      Y = (y) => 246 - (210 * (y - bottom)) / h
    const fmt = (x) => +x.toPrecision(3)
    return `<svg width="540" viewBox="0 0 540 300" role="img" aria-label="${esc(data.y)} against ${esc(data.x)}"><g fill="#264e41" font-size="12" text-anchor="middle">
 ${[0, 0.25, 0.5, 0.75, 1].map((t) => `<path stroke="#dae7df" d="M72 ${246 - 210 * t}h420 M${72 + 420 * t} 36v210"/><text x="47" y="${250 - 210 * t}">${fmt(bottom + t * h)}</text><text x="${72 + 420 * t}" y="264">${fmt(left + t * w)}</text>`).join('')}
 <text x="280" y="289">${esc(data.x)}</text><text transform="translate(14 142)rotate(-90)">${esc(data.y)}</text></g>
 <polyline points="${a.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" stroke="#087659" stroke-width="2.6" fill="none"/>
 ${cursor ? `<circle cx="${X(cursor[0])}" cy="${Y(cursor[1])}" r="6" fill="#ba5721"/>` : ''}</svg>`
  }
  const html =
    () => `<h1>Virtual lab</h1><h2>Molecular shape</h2><label>Molecule<select onchange="ChemLab.draw()" id="model"><option>Water</option><option>Methane</option><option>Carbon dioxide</option><option>Ammonia</option></select></label>
<div id="ball"></div><label>Rotate the model<input style="width:100%" type="range" min="-180" max="180" value="15" id="angle" oninput="ChemLab.draw()"></label>
<p class="muted">Idealised projections. Sphere size changes with depth. Bond lengths and atomic radii are illustrative.</p>
<h2>Strong acid–base titration</h2><p>Start with 25.0 mL of 0.100 M HCl at 25 °C. How much 0.100 M NaOH will bring the pH to 7?</p>
<div id="curve"></div><label>NaOH added<input id="volume" type="range" min="0" max="50" step="0.1" value="12" style="width:100%" oninput="ChemLab.draw()"></label>
<button class="plain" onclick="document.getElementById('volume').value=25;ChemLab.draw()">Jump to equivalence</button>
<p class="muted">Assumes complete dissociation, additive volumes and ideal solutions. The calculation includes water autoionisation.</p>
<h2>Plot experimental data</h2><label>Horizontal axis<input id="xlabel" value="Time (s)"></label><label>Vertical axis<input id="ylabel" value="Gas volume (mL)"></label><label>One x,y pair per line<textarea id="points" placeholder="0,0&#10;10,15&#10;20,22"></textarea></label>
<button onclick="ChemLab.plot()">Plot and find mean rate</button><div id="plot"></div>`
  function plot() {
    const points = $('points')
      .value.trim()
      .split('\n')
      .map((l) => l.split(',').map((v) => (v.trim() ? Number(v) : NaN)))
    const svg = graph({ x: $('xlabel').value, y: $('ylabel').value, points })
    const [x, y] = points.at(-1)
    $('plot').innerHTML =
      svg && points.every(([a], i) => !i || a > points[i - 1][0])
        ? svg +
          'Mean Δy/Δx = ' +
          Number(((y - points[0][1]) / (x - points[0][0])).toPrecision(5))
        : 'Use 2–600 numeric pairs with increasing x values.'
  }
  function draw() {
    const t = (+$('angle').value * Math.PI) / 180,
      i = $('model').selectedIndex
    const [atom, outer, coords, label] = [
      [
        'O',
        'H',
        [
          [-0.791, 0.612, 0],
          [0.791, 0.612, 0],
        ],
        'H₂O · bent · 104.5° · two lone pairs on O',
      ],
      [
        'C',
        'H',
        [
          [1, 1, 1],
          [1, -1, -1],
          [-1, 1, -1],
          [-1, -1, 1],
        ].map((p) => p.map((v) => v / Math.sqrt(3))),
        'CH₄ · tetrahedral · 109.5°',
      ],
      [
        'C',
        'O',
        [
          [-1, 0, 0],
          [1, 0, 0],
        ],
        'CO₂ · linear · 180° · O=C=O',
      ],
      [
        'N',
        'H',
        [0, 2.0944, 4.1888].map((a) => [
          0.937 * Math.cos(a),
          0.372,
          0.937 * Math.sin(a),
        ]),
        'NH₃ · trigonal pyramidal · about 107° · one lone pair on N',
      ],
    ][i]
    const dots = [[0, 0, 0], ...coords].map(([x, y, z], j) => {
      const u = z * Math.cos(t) - x * Math.sin(t),
        v = 0.94 * u + 0.341 * y
      return {
        x: 200 + 104 * (x * Math.cos(t) + z * Math.sin(t)),
        y: 145 + 104 * (0.94 * y - 0.341 * u),
        z: v,
        r: (j ? 21 : 30) * (1 + 0.18 * v),
        a: j ? outer : atom,
      }
    })
    $('ball').innerHTML = `<svg width="400" viewBox="0 0 400 290">${dots
      .slice(1)
      .map(
        (p) =>
          `<path d="M200 145L${p.x} ${p.y}" stroke="#78978b" stroke-width="${i === 2 ? 12 : 6}"/>` +
          (i === 2
            ? `<path d="M200 145L${p.x} ${p.y}" stroke="white" stroke-width="4"/>`
            : ''),
      )
      .join('')}${dots
      .sort((a, b) => a.z - b.z)
      .map(
        (p) =>
          `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" stroke="#567e6f" fill="${{ N: '#3868a2', O: '#ac4636', C: '#33443f', H: '#eef8f4' }[p.a]}"/><text text-anchor="middle" fill="${p.a === 'H' ? '#165844' : 'white'}" x="${p.x}" y="${p.y + 6}">${p.a}</text>`,
      )
      .join('')}</svg><p style="text-align:center">${label}</p>`
    const ph = (v) => {
      const c = (0.1 * (25 - v)) / (25 + v),
        r = -Math.log10((Math.abs(c) + Math.sqrt(c * c + 4e-14)) / 2)
      return c >= 0 ? r : 14 - r
    }
    const v = +$('volume').value
    $('curve').innerHTML =
      graph(
        {
          x: 'NaOH added (mL)',
          y: 'pH',
          points: Array.from({ length: 501 }, (_, i) => [i / 10, ph(i / 10)]),
        },
        [v, ph(v)],
      ) +
      `<div class="wash">${v.toFixed(1)} mL added · pH <strong>${ph(v).toFixed(2)}</strong> · ${v === 25 ? 'Equal amounts of H⁺ and OH⁻ added' : v < 25 ? 'HCl in excess' : 'NaOH in excess'}</div>`
  }
  return { graph, html, draw, plot }
})()
