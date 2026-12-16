const content = document.querySelector('#chapter-content');
const nav = document.querySelector('#chapter-nav');
const sourceDialog = document.querySelector('#source-dialog');
const day = 86400000;
const dateGap = (a, b) => (Date.parse(b) - Date.parse(a)) / day;
const number = new Intl.NumberFormat('zh-CN');
const palette = ['#95564b','#647e79','#a48a60','#c9bca6','#737989','#74875c','#aa775f'];
const datasets = [];
let current = 0;

const sourceLink = (key) => {
  const [name, link] = sources[key];
  return `<a href="${link}" target="_blank" rel="noopener noreferrer">${name}<span aria-hidden="true"> ↗</span></a>`;
};

function headerTable(headers, rows) {
  return `<div class="table-scroll" tabindex="0" aria-label="数据表，可横向滚动"><table><thead><tr>${headers.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function dataControls(dataset) {
  const {headers, rows, refs} = dataset;
  const index = datasets.push(dataset) - 1;
  return `<div class="chart-sources">${refs.map(sourceLink).join('')}</div>
    <details class="table-detail"><summary>查看数据表</summary>${headerTable(headers, rows)}</details>
    <button class="download" type="button" data-download="${index}">下载 CSV <span aria-hidden="true">↓</span></button>`;
}

function dataPanel(title, visual, headers, rows, note, refs) {
  return `<section class="chart-card"><h3>${title}</h3>${visual}
    <p class="data-note">${note}</p>
    ${dataControls({title, headers, rows, note, refs})}
  </section>`;
}

function bars(rows, max, unit) {
  return `<div class="bars"><div class="bar-axis"><span>0</span><span>${number.format(max / 2)}</span><span>${number.format(max)} ${unit}</span></div>
    ${rows.map(([label, value, shown], i) => `<div class="bar-row"><span>${label}</span><div class="bar-track"><button type="button" class="chart-mark bar-fill" style="--size:${value / max * 100}%;--fill:${palette[i % palette.length]}" data-tip="${label} · ${shown ?? number.format(value)} ${unit}" aria-label="${label}，${shown ?? number.format(value)} ${unit}"></button></div><b>${shown ?? number.format(value)}</b></div>`).join('')}</div>`;
}

function durationChart(title, rows, note, refs) {
  const values = rows.map(([label, start, end]) => [label, dateGap(start, end) + 1]);
  const max = Math.ceil(Math.max(...values.map(r => r[1])) / 10) * 10;
  return dataPanel(title, bars(values, max, '天'), ['范围','开始','结束','天数（含首尾）'], rows.map((row, i) => [...row, values[i][1]]), note, refs);
}

const voteCategories = [
  ['赞成','#922f31'],['反对','#416c71'],['弃权','#b39965'],['未投票','#d3c9bb']
];
const votingSeats = 11;
const votePercent = votes => (votes / votingSeats * 100).toFixed(1) + '%';
const voteTip = (resolution, category, count) =>
  `第${resolution}号 · ${voteCategories[category][0]} ${count} 席（${votePercent(count)}）`;

function voteRing({resolution, date, votes}) {
  let start = 0;
  const point = angle => [80 + 68 * Math.sin(angle),80 - 68 * Math.cos(angle)].map(v=>v.toFixed(3)).join(' ');
  const arcs = votes.map((value, index) => {
    if (!value) return '';
    const angle = value / votingSeats * Math.PI * 2;
    const first = point(start);
    const last = point(start + angle);
    start += angle;
    const tip = voteTip(resolution, index, value);
    return `<path d="M${first} A68 68 0 ${angle > Math.PI ? 1 : 0} 1 ${last}" stroke="${voteCategories[index][1]}" class="chart-mark vote-arc" tabindex="0" role="button" aria-label="${tip}" data-tip="${tip}"/>`;
  }).join('');
  return `<section class="vote-resolution" aria-label="第${resolution}号决议">
    <div class="vote-resolution-head"><h4>第${resolution}号决议</h4><time datetime="${date}">${date.replaceAll('-','.')}</time></div>
    <div class="vote-ring">
      <svg viewBox="0 0 160 160" role="group" aria-label="第${resolution}号决议表决构成">${arcs}</svg>
      <div class="vote-ring-total"><strong>${votes[0]}<span> / ${votingSeats}</span></strong><small>席赞成</small></div>
    </div>
    <p class="vote-share"><strong>${votePercent(votes[0])}</strong><span>赞成席位占比</span></p>
    <ul class="vote-counts">${votes.map((count,index)=>`<li><i style="--swatch:${voteCategories[index][1]}"></i>${voteCategories[index][0]} <b>${count}</b></li>`).join('')}</ul>
  </section>`;
}

function voteBars(rows) {
  const axisTop = 23;
  const axisBottom = 202;
  const y = value => axisBottom - (axisBottom - axisTop) * value / votingSeats;
  const groups = rows.map(({resolution,votes}, group) => {
    const left = 33 + group * 76;
    return `<g><text class="vote-group-label" x="${left+28}" y="225" text-anchor="middle">第${resolution}号</text>
      ${votes.map((value,index)=>{
        const x = left + 14*index, tip = voteTip(resolution, index, value);
        return `<g class="chart-mark" role="button" tabindex="0" data-tip="${tip}" aria-label="${tip}">
          <rect x="${x}" y="${value ? y(value) : axisBottom-1}" width="11" height="${Math.max(1,axisBottom-y(value))}" rx="1.2" fill="${voteCategories[index][1]}"/>
          <text x="${x+5.5}" y="${y(value)-5}" text-anchor="middle">${value}</text></g>`;
      }).join('')}</g>`;
  }).join('');
  return `<section class="vote-comparison">
    <h4>表决对比 <span>席位数</span></h4>
    <svg viewBox="0 0 264 234" role="group" aria-label="三项决议表决席位数对比">
      ${[0,2,4,6,8,10].map(v=>`<line x1="26" x2="253" y1="${y(v)}" y2="${y(v)}"/><text x="21" y="${y(v)+3}" text-anchor="end">${v}</text>`).join('')}
      ${groups}
    </svg>
    <ul class="vote-comparison-key">${voteCategories.map(([label,color])=>`<li><i style="--swatch:${color}"></i>${label}</li>`).join('')}</ul>
  </section>`;
}

function voteChart() {
  const title = '安理会三项决议的表决结果';
  const rows = [
    {resolution:82,date:'1950-06-25',votes:[9,0,1,1],summary:'要求立即停止敌对行动，并要求朝鲜当局将武装部队撤回三八线。',source:'un82'},
    {resolution:83,date:'1950-06-27',votes:[7,1,0,3],summary:'建议联合国会员国向韩国提供必要援助，以击退武装进攻并恢复地区和平与安全。',source:'un83'},
    {resolution:84,date:'1950-07-07',votes:[7,0,3,1],summary:'建议提供军队和其他援助的会员国，将这些力量和援助交由美国领导的统一司令部指挥。',source:'un84'}
  ];
  const headers = ['决议','通过日期',...voteCategories.map(([label])=>label+'（席）'),'总席位','赞成席位占比','决议要点'];
  const tableRows = rows.map(({resolution,date,votes,summary})=>[`第${resolution}号`,date,...votes,votingSeats,votePercent(votes[0]),summary]);
  const refs = rows.map(row=>row.source);
  const note = '占比以当时安理会全部 11 个席位为分母，含未投票席位。第83号按联合国逐国投票记录统计：南斯拉夫反对，埃及、印度和苏联未投票。决议目录另列 7–1–2 的表决摘要。';
  const dataset = {title,headers,rows:tableRows,note,refs};
  return `<section class="vote-exhibit">
    <header class="vote-exhibit-heading">
      <div><h3>${title}</h3><p lang="en">UN Security Council Voting Results</p></div>
      <span>1950.06 — 1950.07</span>
    </header>
    <div class="vote-exhibit-grid">
      <div class="vote-rings">${rows.map(voteRing).join('')}</div>
      ${voteBars(rows)}
    </div>
    <div class="vote-notes">
      <section><h4>决议要点</h4><ul>${rows.map(({resolution,summary})=>`<li><b>第${resolution}号</b><span>${summary}</span></li>`).join('')}</ul></section>
      <section><h4>数据说明</h4><p>${note} <a href="https://digitallibrary.un.org/record/112026" target="_blank" rel="noopener noreferrer">查看决议目录</a></p></section>
    </div>
    <div class="vote-exhibit-controls">${dataControls(dataset)}</div>
  </section>`;
}

function parallelChart() {
  const start = '1951-06-01', end = '1953-07-27';
  const position = date => 100 * dateGap(start,date) / dateGap(start,end);
  const rows = [
    ['谈判','1951-07-10','开城首谈'],['谈判','1951-10-25','移至板门店'],['谈判','1952-10-08','正式谈判休会'],['谈判','1953-04-26','正式谈判重开'],['谈判','1953-07-27','签署停战协定'],
    ['战事','1951-06-10','第五次战役结束'],['战事','1952-10-14','上甘岭战役开始'],['战事','1952-11-25','上甘岭战役结束'],['战事','1953-07-13','金城战役开始']
  ];
  const years = [['1951',start],['1952','1952-01-01'],['1953','1953-01-01']];
  const lanes = ['谈判','战事'].map((kind,i) => {
    const events = rows.filter(row=>row[0]===kind);
    const marks = events.map(([,date,event],index) => {
      const positionStyle = `--at:${position(date)}%`;
      return `<div class="parallel-event ${index%2 ? 'below' : 'above'}" style="${positionStyle}">
        <button type="button" class="chart-mark" aria-label="${date} ${event}" data-tip="${date} · ${event}"></button>
        <div class="parallel-event-label"><time datetime="${date}">${date.replaceAll('-','.')}</time><span>${event}</span></div></div>`;
    }).join('');
    const pause = kind === '谈判' ? `<span class="pause" style="left:${position('1952-10-08')}%;width:${position('1953-04-26')-position('1952-10-08')}%"></span>` : '';
    return `<div class="parallel-row" style="--fill:${palette[i]}"><b>${kind}</b><div class="parallel-track">${pause}${marks}</div></div>`;
  }).join('');
  const visual = `<div class="parallel-scroll" tabindex="0" role="region" aria-label="谈判与战事双轨时间图">
    <p class="parallel-scroll-note">左右滑动查看完整时间轴</p><div class="parallel">
      <div class="parallel-scale">${years.map(([year,date])=>`<span style="left:${position(date)}%">${year}</span>`).join('')}</div>
      ${lanes}
    </div></div>`;
  return dataPanel('边谈边打 · 双轨时间图', visual, ['轨道','日期','事件'], rows, '节点位置按公历日期比例绘制。谈判轨道的虚线表示休会，最右侧的签署节点标记两条轨道的共同终点。', ['talks','parallel','yearbook','hill','jincheng','armistice']);
}

const formationIcons = {
  artillery: `<path d="M13 39h64v6H13z M30 38l6-18 22 18z M35 21 73 5l4 5-38 19z M18 38l-9-5-3 4 11 6z" fill="currentColor"/>
    <circle cx="26" cy="46" r="9" fill="currentColor"/><circle cx="66" cy="46" r="9" fill="currentColor"/>
    <circle cx="26" cy="46" r="4" class="formation-icon-detail"/><circle cx="66" cy="46" r="4" class="formation-icon-detail"/>`,
  truck: `<path d="M3 38V24a11 11 0 0 1 11-11h37a8 8 0 0 1 8 8v17z M54 38V20h18l11 12 11 3 3 11H3v-8z" fill="currentColor"/>
    <path d="M62 24h8l8 9H62z" class="formation-icon-detail"/><path d="M8 34h45M17 17v13m12-13v13m12-13v13" class="formation-icon-line"/>
    <circle cx="19" cy="46" r="9" fill="currentColor"/><circle cx="35" cy="46" r="9" fill="currentColor"/><circle cx="79" cy="46" r="9" fill="currentColor"/>
    <circle cx="19" cy="46" r="4" class="formation-icon-detail"/><circle cx="35" cy="46" r="4" class="formation-icon-detail"/><circle cx="79" cy="46" r="4" class="formation-icon-detail"/>`,
  cavalry: `<path d="M13 37q1-9 18-10l20 1 13-12 7-5 2 7 8 9-3 5-9-4-7 13-14 3-16-1-8 9H13l7-9-5-2-10 7-4-1z M53 41l10 4 5 9h-7l-5-6-13-3z M31 39l4 8-3 8h-6l2-8-5-6z" fill="currentColor"/>
    <circle cx="40" cy="8" r="5" fill="currentColor"/><path d="M36 13q4-5 9 0l4 10 12-2 1 4-14 4-6-6-2 10 7 8-5 4-11-13z" fill="currentColor"/>
    <path d="m29 30 15 2 5 12m12-21 8 1" class="formation-icon-line"/>`,
  engineering: `<path d="M14 12q-4 6 2 12l6 4 8-8-6-9q-5-5-10 1z M23 26l5-5 38 31-4 5z M15 52l40-39 5 5-40 39z M52 9q15-6 34 12l-2 4Q67 13 55 17z" fill="currentColor"/>
    <path d="m18 14-1 6 4 3m36-9 18 5" class="formation-icon-line"/>`
};

function formationChart() {
  const title = '东北边防军组建决定所列支援团';
  const categories = [
    {label:'高射炮兵',count:4,color:'#95543f',icon:'artillery'},
    {label:'汽车兵',count:3,color:'#546657',icon:'truck'},
    {label:'骑兵',count:1,color:'#8a6735',icon:'cavalry'},
    {label:'工兵',count:1,color:'#806b50',icon:'engineering'}
  ];
  const note = '1950年7月组建决定所列的四种团级支援单位。同期的步兵军与炮兵师另有编制。';
  const dataset = {title, headers:['类别','团数'], rows:categories.map(({label,count})=>[label,count]), note, refs:['formation']};
  const total = categories.reduce((sum,{count})=>sum+count,0);
  const baseline = 322;
  const step = 61;
  const max = Math.max(...categories.map(({count})=>count));
  const marks = categories.map(({label,count,color,icon}, index) => {
    const x = 70 + index*171;
    const top = baseline-count*step;
    const tip = `${label} · ${count} 团`;
    return `<g class="chart-mark formation-mark" data-tip="${tip}" aria-label="${tip}" role="button" tabindex="0"
      style="color:${color};--bar-color:${color}">
      <g transform="translate(${x+19} ${top-55})" aria-hidden="true">${formationIcons[icon]}</g>
      <path class="formation-column" d="M${x} ${baseline} V${top+12} Q${x} ${top} ${x+12} ${top} H${x+116} Q${x+128} ${top} ${x+128} ${top+12} V${baseline}Z"/>
      <path class="formation-column-hills" d="M${x} ${baseline-19} l23-13 11 4 27-20 20 12 16-7 31 20 v23h-128z"/>
      <text x="${x+64}" y="${top+38}" text-anchor="middle" class="formation-value">${count}<tspan> 团</tspan></text>
      <rect x="${x}" y="337" width="128" height="31" rx="15.5" class="formation-category"/>
      <text x="${x+64}" y="359" text-anchor="middle" class="formation-category-text">${label}</text>
    </g>`;
  }).join('');
  return `<section class="chart-card formation-exhibit" aria-labelledby="formation-title">
    <figure class="formation-figure">
      <div class="formation-plot">
        <header class="formation-heading"><h3 id="formation-title">${title}</h3><p>1950 年 7 月组建，共 ${categories.length} 类、${total} 个团</p></header>
        <svg viewBox="0 0 760 380" role="group" aria-label="四类支援团的纵向柱状图，纵轴为团数">
          <defs><linearGradient id="formation-fade" x2="0" y2="1"><stop stop-color="#887757" stop-opacity=".23"/><stop offset="1" stop-color="#887757" stop-opacity="0"/></linearGradient></defs>
          <path aria-hidden="true" fill="url(#formation-fade)" d="M285 64 327 49 347 51 388 30 410 41 462 13 492 31 532 17 566 38 619 8 639 14 654 7 704 30 727 15 760 25V120H285Z"/>
          <path aria-hidden="true" class="formation-mountain-ridge" d="m347 51 41-21 22 11 52-28 30 18 40-14 34 21 53-30 20 6 15-7 50 23 23-15 33 10m-284-7 18 23 14-8m112-15 18 19 20-17"/>
          <text class="formation-axis-text" x="12" y="35">团数</text>
          ${Array.from({length:max+1},(_,value)=>{
            const y=baseline-value*step;
            return `<path class="formation-grid" d="M45 ${y}H744"/><text class="formation-axis-text" x="25" y="${y+6}" text-anchor="middle">${value}</text>`;
          }).join('')}
          ${marks}
          <path class="formation-axis" d="M45 52V322H744m-699-270-5 9m5-9 5 9m694 261-9-5m9 5-9 5"/>
        </svg>
      </div>
      <ul class="formation-mobile-key" aria-label="各类支援团数量">${categories.map(({label,count})=>`<li><span>${label}</span><b>${count} 团</b></li>`).join('')}</ul>
      <figcaption class="data-note">${note}</figcaption>
    </figure>
    ${dataControls(dataset)}
  </section>`;
}

function campaignRoseChart() {
  const title = '五次战役历时对照';
  const rows = campaigns.map(([name,start,end])=>[name,start,end,dateGap(start,end)+1]);
  const colors = ['#964d3d','#536e60','#a37a36','#465d70','#826653'];
  const note = '历时含起止两日。第二次战役采用全国征兵网所载范围。各扇区角度相同，有色面积与天数成正比。';
  const dataset = {title, rows, note, headers:['战役','开始','结束','历时（天）'], refs:['campaign','second','security']};
  const center = [303,205];
  const innerRadius = 17;
  const maxRadius = 164;
  const scaleMax = Math.ceil(Math.max(...rows.map(row=>row[3]))/30)*30;
  const radius = days => Math.sqrt(innerRadius**2 + (maxRadius**2-innerRadius**2)*days/scaleMax);
  const angleStep = 2*Math.PI/rows.length;
  const point = (angle,r) => [
    Math.round((center[0]+Math.sin(angle)*r)*100)/100,
    Math.round((center[1]-Math.cos(angle)*r)*100)/100
  ];
  const callouts = {0:{x:413,y:58,width:179},2:{x:270,y:372,width:179}};
  const sectors = rows.map(([name,start,end,days], index) => {
    const a = index*angleStep, b = a+angleStep, mid = (a+b)/2, r = radius(days);
    const outerStart = point(a,r).join(' '), outerEnd = point(b,r).join(' ');
    const innerStart = point(a,innerRadius).join(' '), innerEnd = point(b,innerRadius).join(' ');
    const tip = `${name}战役 · ${days}天（${start} 至 ${end}，含首尾）`;
    const callout = callouts[index];
    const [x,y] = point(mid,r*(callout ? .84 : .68));
    let label = `<text class="rose-inside" x="${x}" y="${y-1}" text-anchor="middle">${name}战役<tspan x="${x}" dy="25">${days}天</tspan></text>`;
    if (callout) {
      const {x:left,y:top,width} = callout;
      const anchor = index === 0 ? [left,top+19] : [left+width/2,top];
      label = `<path class="rose-leader" d="M${x} ${y} L${anchor.join(' ')}"/><circle class="rose-leader-dot" cx="${x}" cy="${y}" r="3.5"/>
        <rect class="rose-label-box" x="${left}" y="${top}" width="${width}" height="38" rx="5"/>
        <text class="rose-callout" x="${left+width/2}" y="${top+25}" text-anchor="middle">${name}战役<tspan> · ${days}天</tspan></text>`;
    }
    return `<g class="chart-mark rose-mark" role="button" tabindex="0" aria-label="${tip}" data-tip="${tip}" style="--rose-color:${colors[index]}">
      <path class="rose-sector" d="M${innerStart} L${outerStart} A${r} ${r} 0 0 1 ${outerEnd} L${innerEnd} A${innerRadius} ${innerRadius} 0 0 0 ${innerStart}Z"/>
      ${label}</g>`;
  }).join('');
  return `<section class="chart-card rose-exhibit" aria-labelledby="rose-title">
    <figure>
      <div class="rose-plot">
        <header class="rose-heading"><h3 id="rose-title">${title}</h3><p>以天数统计（含起止两日）</p></header>
        <svg viewBox="0 0 620 424" role="group" aria-label="南丁格尔玫瑰图，五个等角扇区的面积与各战役历时成正比">
          <path class="rose-landscape" d="M0 345 61 327 94 340 158 295 198 311 243 342 286 330 335 359 406 338 467 320 517 275 555 297 620 252V424H0Z"/>
          <path class="rose-landscape rose-landscape-front" d="M0 376 50 355 111 367 164 339 215 370 274 375 328 355 381 377 442 353 489 365 554 321 582 330 620 310V424H0Z"/>
          ${Array.from({length:scaleMax/30},(_,i)=>{
            const tick = (i+1)*30, r = radius(tick);
            return `<circle class="rose-grid" cx="${center[0]}" cy="${center[1]}" r="${r}"/><text class="rose-scale" x="${center[0]+7}" y="${center[1]-r+5}">${tick}天</text>`;
          }).join('')}
          <path class="rose-axis" d="M303 205V35"/>
          ${sectors}
          <circle class="rose-center" cx="${center[0]}" cy="${center[1]}" r="${innerRadius-1}"/>
          <text class="rose-zero" x="${center[0]}" y="${center[1]+4}" text-anchor="middle">0</text>
        </svg>
      </div>
      <ul class="rose-key" aria-label="各战役历时">${rows.map(([name,,,days],i)=>`<li><i style="--swatch:${colors[i]}"></i><span>${name}战役</span><b>${days}天</b></li>`).join('')}</ul>
      <figcaption class="data-note">${note}</figcaption>
    </figure>
    ${dataControls(dataset)}
  </section>`;
}

function casualtyPictogram() {
  const title = '抗美援朝志愿军伤亡人数';
  const rows = [['战斗中负伤',22.1], ['战斗中牺牲',11.5], ['事故伤亡和病故等',2.5]];
  const peoplePerIcon = 2.5;
  const iconSlots = Math.ceil(Math.max(...rows.map(([,value])=>value))/peoplePerIcon);
  const note = '沿用国家发展改革委刊载资料中的分类与约数。每个完整人形代表约2.5万人，部分人形按比例显示。';
  const person = '<circle cx="9" cy="4" r="3.1"/><path d="M6.1 8h5.8c1.2 0 2 .7 2.4 1.8l2 6c.5 1.5-1.5 2.3-2.1.8l-1.4-3.9v5l.9 9.3a1.5 1.5 0 0 1-3 .3L9.4 20h-.8l-1.3 7.3a1.5 1.5 0 0 1-3-.3l.9-9.3v-5l-1.4 3.9c-.6 1.5-2.6.7-2.1-.8l2-6C4.1 8.7 4.9 8 6.1 8Z"/>';
  const visual = rows.map(([label,value],rowIndex)=>{
    const iconCount = value/peoplePerIcon;
    const icons = Array.from({length:Math.ceil(iconCount)},(_,index)=>{
      const fraction = Math.min(1,iconCount-index);
      const offset = index*21;
      return `<svg x="${offset}" width="${18*fraction}" height="29" viewBox="0 0 ${18*fraction} 29" class="casualty-person">${person}</svg>`;
    }).join('');
    const detail = `${label} · 约${value}万人`;
    return `<li class="casualty-row" style="--casualty-ink:${palette[rowIndex]}">
      <span>${label}</span><button type="button" class="chart-mark casualty-people" aria-label="${detail}" data-tip="${detail}">
        <svg viewBox="0 0 ${iconSlots*21-3} 29" aria-hidden="true">${icons}</svg>
      </button><strong>约${value}万人</strong></li>`;
  }).join('');
  return `<section class="chart-card casualty-card" aria-labelledby="casualty-title">
    <figure class="casualty-figure">
      <div class="casualty-heading"><h3 id="casualty-title">${title}</h3><p>1950—1953</p></div>
      <ul class="casualty-rows" aria-label="伤亡类别和人数">${visual}</ul>
      <figcaption>每个完整人形代表约 2.5 万人，部分人形按比例填充。</figcaption>
    </figure>
    <p class="data-note">沿用国家发展改革委刊载资料中的分类与约数。</p>
    ${dataControls({title,headers:['资料分类','数量（万人）'],rows:rows.map(([label,value])=>[label,`约${value}`]),note,refs:['loss']})}
  </section>`;
}

const chartByChapter = {
  votes: voteChart,
  formation: formationChart,
  second: () => {
    const rows = [['全战役','朝鲜半岛北部','1950.11.07—12.24','志愿军与朝鲜人民军'],['西线','清川江','11月25日大规模反击','志愿军第38军等'],['东线','长津湖、兴南','11月27日展开激烈交战','志愿军第9兵团']];
    return dataPanel('东西战线对照','',['范围','主要地点','时间锚点','相关部队'],rows,'西线和东线为同一战役的两条战线。',['security','second']);
  },
  third: () => {
    const rows = [['中国人民志愿军',5800,'5,800余'],['朝鲜人民军',2700,'2,700余']];
    return dataPanel('第三次战役中朝军队伤亡',bars(rows,6000,'人'),['军队','伤亡（人）'],rows.map(([a,,b])=>[a,b]),'条长按约数绘制，保留原资料的“余人”口径。',['campaign']);
  },
  campaigns: campaignRoseChart,
  talks: parallelChart,
  hill: () => {
    return durationChart('上甘岭战役的三个阶段',[['地表阵地争夺','1952-10-14','1952-10-20'],['坑道坚守','1952-10-21','1952-10-29'],['恢复阵地','1952-10-30','1952-11-25']],'按该史料的阶段划分，三个区间合计43天。',['hill','hillStages']);
  },
  armistice: casualtyPictogram
};

const coast = [
  [124.39,40.12],[124.62,39.65],[125.22,39.62],[125.41,39.15],[125.06,38.76],[124.72,38.62],[125.16,38.51],[125.28,38.15],[125.03,37.91],[125.69,37.70],[126.36,37.77],[126.64,37.38],[126.63,37.03],[126.32,36.80],[126.55,36.56],[126.37,36.11],[126.72,35.72],[126.48,35.31],[126.29,34.80],[126.57,34.36],[127.03,34.46],[127.53,34.76],[128.13,34.81],[128.69,34.93],[129.08,35.10],[129.44,35.64],[129.42,36.12],[129.48,36.60],[129.14,37.22],[128.88,37.68],[128.55,38.09],[128.25,38.62],[127.77,39.04],[127.48,39.28],[127.62,39.79],[128.15,40.12],[128.83,40.45],[129.55,40.85],[129.73,41.23],[129.68,41.76],[130.38,42.25],
  [129.24,42.40],[128.02,41.40],[127.10,41.50],[126.49,41.81],[125.89,40.94],[125.00,40.49]
];
const chinaCoast = [[123.25,38.91],[123.70,39.31],[124.39,40.12],[125,40.49],[125.89,40.94],[126.49,41.81],[127.10,41.50],[128.02,41.40],[129.24,42.40],[130.38,42.25],[131.10,42.75],[131.30,43.38],[123.10,43.38]];
const mapWidth = 420;
const mapHeight = 252;
const overviewScale = 23;
const mapDirections = {
  outbreak: ['开战初期 · 向南推进'],
  formation: ['志愿军 · 跨鸭绿江入朝'],
  first: ['战事转移 · 清川江方向'],
  second: ['西线 · 清川江方向南撤','东线 · 向兴南撤离'],
  third: ['中朝军队 · 由三八线向汉城推进'],
  fourth: ['联合国军反击 · 战线北移'],
  fifth: ['中朝军队 · 进攻阶段主要方向'],
  talks: ['会址迁移 · 开城至板门店'],
  hill: ['战事展开 · 南侧至上甘岭'],
  jincheng: ['金城一带 · 战线变化方向']
};

function mapProjection(chapter, overview) {
  const points = [...chapter.places.map(([,lon,lat]) => [lon,lat]), ...chapter.routes.flat()];
  const longitudes = points.map(([lon]) => lon);
  const latitudes = points.map(([,lat]) => lat);
  const west = Math.min(...longitudes), east = Math.max(...longitudes);
  const south = Math.min(...latitudes), north = Math.max(...latitudes);
  const lon = overview ? 126.95 : (west + east) / 2;
  const lat = overview ? 38.48 : (south + north) / 2;
  const longitudeRatio = Math.cos(lat * Math.PI / 180);
  const scale = overview ? overviewScale : Math.min(
    450,
    224 / Math.max((east - west) * longitudeRatio, .4),
    145 / Math.max(north - south, .23)
  );
  return ([x,y]) => [
    Math.round(mapWidth / 2 + (x - lon) * scale * longitudeRatio),
    Math.round(mapHeight / 2 + (lat - y) * scale)
  ];
}

function mapLabels(chapter, project) {
  const markers = chapter.places.map(([name, lon, lat]) => ({name, point:project([lon,lat])}));
  const obstructs = ([x,y,w,h], [a,b,c,d]) => x < a+c && x+w > a && y < b+d && y+h > b;
  const occupied = [[379,6,36,50], ...markers.map(({point:[x,y]})=>[x-6,y-6,12,12])];
  const labels = markers.map(({name,point:[x,y]}) => {
    const width = [...name].length * 15 + 16;
    const height = 24;
    const options = [
      [x+17,y-13],[x-width-17,y-13],[x-width/2,y+19],[x-width/2,y-43],
      [x+20,y-43],[x-width-20,y-43],[x+20,y+19],[x-width-20,y+19],
      [x+27,y-68],[x-width-27,y+42],[x+27,y+42],[x-width-27,y-68]
    ];
    const position = options.map(([a,b])=>[
      Math.round(Math.max(7,Math.min(a,mapWidth-width-7))),
      Math.round(Math.max(7,Math.min(b,mapHeight-height-7))),
      width,height
    ]).find(box=>!occupied.some(other=>obstructs(box,other)));
    if (!position) return {name,x,y};
    occupied.push([position[0]-3,position[1]-3,width+6,height+6]);
    return {name,x,y,position};
  });
  return labels.map(({name,x,y,position}) => {
    if (!position) return `<circle class="map-point" cx="${x}" cy="${y}" r="4"><title>${name}</title></circle>`;
    const [left,top,width,height] = position;
    const anchorX = Math.max(left,Math.min(left+width,x));
    const anchorY = Math.max(top,Math.min(top+height,y));
    return `<g class="map-label">
      <line x1="${x}" y1="${y}" x2="${anchorX}" y2="${anchorY}"/>
      <circle class="map-point" cx="${x}" cy="${y}" r="4"/>
      <rect x="${left}" y="${top}" width="${width}" height="${height}" rx="4"/>
      <text x="${left+width/2}" y="${top+17}" text-anchor="middle">${name}</text>
    </g>`;
  }).join('');
}

function mapLatitudeVisible(chapter, overview) {
  const [, y] = mapProjection(chapter, overview)([126,38]);
  return y > 1 && y < mapHeight - 1;
}

function atlasMarkup(chapter, overview) {
  const project = mapProjection(chapter, overview);
  const coordinates = points => points.map(point=>project(point).join(',')).join(' ');
  const [,parallelY] = project([126,38]);
  const [islandX,islandY] = project([126.55,33.40]);
  const border = chinaCoast.slice(2,10);
  const routeMarkup = chapter.routes.map((path,index) => {
    const shortened = path.map(project);
    const [a,b] = shortened.at(-2);
    const [x,y] = shortened.at(-1);
    const length = Math.hypot(x-a,y-b);
    const trim = Math.min(9, length / 3);
    if (length) shortened[shortened.length-1] = [x - (x-a)/length*trim, y - (y-b)/length*trim];
    const points = shortened.map(point=>point.join(',')).join(' ');
    return `<g class="map-direction direction-${index}">
      <polyline class="route-underlay" points="${points}" marker-end="url(#arrow-${index})"/>
      <polyline class="route" points="${points}" pathLength="1" marker-end="url(#arrow-${index})"/>
    </g>`;
  }).join('');
  return `<svg class="atlas" viewBox="0 0 ${mapWidth} ${mapHeight}" role="img" aria-label="${chapter.title}，${overview ? '半岛全图' : '本章局部'}，${chapter.places.map(([label])=>label).join('、')}">
    <defs>
      <marker id="arrow-0" class="direction-0" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" refX="9" refY="5.5" orient="auto"><path d="M0 0 11 5.5 0 11 2.5 5.5Z"/></marker>
      <marker id="arrow-1" class="direction-1" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" refX="9" refY="5.5" orient="auto"><path d="M0 0 11 5.5 0 11 2.5 5.5Z"/></marker>
    </defs>
    <rect width="${mapWidth}" height="${mapHeight}" class="map-sea"/>
    <polygon points="${coordinates(chinaCoast)}" class="land china"/>
    <polygon points="${coordinates(coast)}" class="land peninsula"/>
    ${overview ? `<ellipse cx="${islandX}" cy="${islandY}" rx="10" ry="4" class="land peninsula" transform="rotate(-12 ${islandX} ${islandY})"/>` : ''}
    <polyline class="map-border" points="${coordinates(border)}"/>
    <path class="latitude" d="M 0 ${parallelY} H ${mapWidth}"/>
    ${overview ? '<text x="50" y="175" class="map-region">黄海</text><text x="326" y="157" class="map-region">日本海</text><text x="119" y="37" class="map-region">中国东北</text>' : ''}
    <g transform="translate(397 35)" class="north"><path d="M 0 -12 L 5 4 L 0 1 L -5 4 Z"/><text y="-17" text-anchor="middle">北</text></g>
    ${routeMarkup}${mapLabels(chapter, project)}</svg>`;
}

function mapMarkup(chapter) {
  const directions = mapDirections[chapter.id] ?? [];
  return `<figure class="map-card"><div class="map-header">
    <h3>历史地图</h3>
    <div class="map-switch" role="group" aria-label="地图范围">
      <button type="button" data-map-view="local" aria-pressed="true" aria-controls="map-plot">本章局部</button>
      <button type="button" data-map-view="overview" aria-pressed="false" aria-controls="map-plot">半岛全图</button>
    </div>
  </div>
  <div id="map-plot">${atlasMarkup(chapter, false)}</div>
  <figcaption>
    <ul class="map-key" aria-label="地图图例">
      ${directions.map((label,index)=>`<li><i class="key-arrow direction-${index}" aria-hidden="true"></i><span>${label}</span></li>`).join('')}
      <li><i class="key-point" aria-hidden="true"></i><span>本章地点</span></li>
      <li data-map-latitude ${mapLatitudeVisible(chapter, false) ? '' : 'hidden'}><i class="key-latitude" aria-hidden="true"></i><span>北纬 38°</span></li>
    </ul>
    <p class="map-caption">${chapter.mapNote}</p>
    <div class="map-footer"><span>历史位置与大致方向示意</span>
    ${directions.length ? '<button type="button" class="replay" aria-label="重播地图方向动画">重播动线</button>' : ''}
    </div>
  </figcaption></figure>`;
}

const groupNames = [...new Set(chapters.map(c => c.group))];
nav.innerHTML = groupNames.map(group => `<div class="chapter-group"><h3>${group}</h3><ol>${chapters.filter(c => c.group === group).map(c => `<li><a href="#${c.id}" data-chapter="${chapters.indexOf(c)}"><span class="node" aria-hidden="true"></span><span><time>${c.date}</time><b>${c.title}</b></span></a></li>`).join('')}</ol></div>`).join('');

function eventTimeline(chapter) {
  const nodes = chapter.events.map(([date,label],index) => {
    const datetime = /^\d{4}-\d{2}-\d{2}$/.test(date) ? ` datetime="${date}"` : '';
    return `<li class="${index%2 ? 'below' : 'above'}" style="--event-column:${index+1}">
      <div class="event-label"><time${datetime}>${date.replaceAll('-','.')}</time><span>${label}</span></div>
      <span class="event-node" aria-hidden="true"></span></li>`;
  }).join('');
  const continuation = chapter.id === 'talks'
    ? '<a class="event-continuation" href="#armistice" data-chapter="'+chapters.findIndex(item=>item.id==='armistice')+'">接着看：停战协定签署</a>'
    : '';
  return `<section class="reading-block" id="chronology"><h2>事件记录</h2>
    <div class="event-card"><ol class="event-timeline" style="--event-count:${chapter.events.length}">${nodes}</ol>
    <p class="event-timeline-note">节点等距排列${continuation ? ' · ' + continuation : ''}</p></div>
  </section>`;
}

function render(index, jump = false) {
  current = index;
  const chapter = chapters[index];
  datasets.length = 0;
  const chart = chartByChapter[chapter.chart]?.();
  const page = index + 1;
  const figure = chapter.figure && `<figure class="archive-photo ${chapter.id === 'armistice' ? 'wide' : ''}">
    <img src="images/${chapter.figure[0]}" alt="${chapter.figure[1]}" loading="lazy">
    <figcaption><b>${chapter.figure[1]}</b><p>${chapter.figure[2]}</p>${sourceLink(chapter.figure[3])}</figcaption></figure>`;
  content.innerHTML = `<article class="chapter-screen">
      <div class="chapter-top"><div class="trail"><span>${chapter.group}</span><span>${String(page).padStart(2,'0')} / ${chapters.length}</span></div>
      <div class="chapter-top-grid"><div class="chapter-intro">
        <p class="chapter-date">${chapter.period}</p><h2>${chapter.title}</h2><p class="chapter-subtitle">${chapter.subtitle}</p>
        <p class="chapter-lead">${chapter.lead}</p>
        <nav class="local-nav" aria-label="本章内容"><a href="#chronology" data-local="chronology">事件记录</a><a href="#reading-notes" data-local="reading-notes">历史经过</a>${chart ? '<a href="#chapter-data" data-local="chapter-data">图表与数据</a>' : ''}</nav></div>
        ${mapMarkup(chapter)}
      </div></div>
      ${eventTimeline(chapter)}
      <section class="reading-block" id="reading-notes"><h2>历史经过</h2><div class="sections">${chapter.sections.map(([title,text])=> `<section><h3>${title}</h3><p>${text}</p></section>`).join('')}</div>${figure || ''}${chapter.film ? `<div class="film"><span aria-hidden="true">▶</span>${sourceLink(chapter.film)}</div>` : ''}</section>
      ${chart ? `<section class="reading-block" id="chapter-data"><h2>图表与数据</h2>${chart}</section>` : ''}
      <section class="reading-block references"><h2>本章史料</h2><ul>${chapter.sources.map(key=>`<li>${sourceLink(key)}</li>`).join('')}</ul></section>
      <nav class="pagination" aria-label="章节翻页">${navLink(index-1,'上一章')}${navLink(index+1,'下一章')}</nav>
    </article><output id="chart-tooltip" class="chart-tooltip" aria-live="polite" hidden></output>`;

  nav.querySelectorAll('[data-chapter]').forEach(a => {
    if (Number(a.dataset.chapter) === index) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if (jump) {
    const heading = content.querySelector('.chapter-intro h2');
    heading.setAttribute('tabindex','-1');
    heading.focus({preventScroll:true});
    document.querySelector('#chapter').scrollIntoView({block:'start'});
  }
}

function navLink(index, label) {
  const chapter = chapters[index];
  return chapter ? `<a data-chapter="${index}" href="#${chapter.id}"><small>${label}</small><b>${chapter.title}</b></a>` : '<span></span>';
}

function renderFromHash(jump) {
  const index = chapters.findIndex(c => '#'+c.id === location.hash);
  if (index >= 0) render(index, jump);
  else if (!location.hash || location.hash === '#timeline') render(0);
}

function csvDownload(index) {
  const {title,headers,rows,note,refs} = datasets[index];
  const quote = value => `"${String(value).replaceAll('"','""')}"`;
  const data = [headers, ...rows, [], ['统计口径',note], ...refs.map(key=>['来源',...sources[key]])];
  const blob = new Blob(['\ufeff'+data.map(row=>row.map(quote).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {href:url,download:title+'.csv'});
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

document.addEventListener('click', event => {
  const control = event.target.closest('[data-chapter]');
  if (control && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    const index = Number(control.dataset.chapter);
    if (index !== current || location.hash !== control.hash) history.pushState(null,'',control.hash);
    render(index,true);
    return;
  }
  const local = event.target.closest('[data-local]');
  if (local) {
    event.preventDefault();
    const target = document.getElementById(local.dataset.local);
    target.setAttribute('tabindex', '-1');
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
  const download = event.target.closest('[data-download]');
  if (download) csvDownload(Number(download.dataset.download));
  const mapControl = event.target.closest('[data-map-view]');
  if (mapControl && mapControl.getAttribute('aria-pressed') !== 'true') {
    const map = mapControl.closest('.map-card');
    map.querySelectorAll('[data-map-view]').forEach(button => {
      button.setAttribute('aria-pressed', String(button === mapControl));
    });
    const overview = mapControl.dataset.mapView === 'overview';
    const chapter = chapters[current];
    map.querySelector('#map-plot').innerHTML = atlasMarkup(chapter, overview);
    map.querySelector('[data-map-latitude]').hidden = !mapLatitudeVisible(chapter, overview);
  }
  if (event.target.closest('.replay')) {
    content.querySelectorAll('.route').forEach(route => {
      route.getAnimations().forEach(animation => {
        animation.currentTime = 0;
        animation.play();
      });
    });
  }
  const mark = event.target.closest('[data-tip]');
  if (mark) showTip(mark);
  else if (!event.target.closest('#chart-tooltip')) hideTip();
});

window.addEventListener('popstate', () => renderFromHash(true));
window.addEventListener('hashchange', () => {
  const index = chapters.findIndex(c => '#'+c.id === location.hash);
  if (index >= 0 && index !== current) render(index, true);
});

function showTip(mark) {
  const tooltip = document.querySelector('#chart-tooltip');
  const rect = mark.getBoundingClientRect();
  tooltip.hidden = false;
  tooltip.textContent = mark.dataset.tip;
  tooltip.style.left = Math.max(8, Math.min(innerWidth-tooltip.offsetWidth-8, rect.left+rect.width/2-tooltip.offsetWidth/2)) + 'px';
  const above = rect.top-tooltip.offsetHeight-9;
  tooltip.style.top = (above > 5 ? above : rect.bottom+9) + 'px';
}
function hideTip() {
  const tooltip = document.querySelector('#chart-tooltip');
  if (tooltip) tooltip.hidden = true;
}
content.addEventListener('pointerover',event=> {
  const mark = event.target.closest('[data-tip]');
  if (mark && !mark.contains(event.relatedTarget)) showTip(mark);
});
content.addEventListener('pointerout',event=> {
  const mark = event.target.closest('[data-tip]');
  if (mark && !mark.contains(event.relatedTarget) && document.activeElement !== mark) hideTip();
});
content.addEventListener('focusin',event=> {
  const mark = event.target.closest('[data-tip]');
  if (mark) showTip(mark);
});
content.addEventListener('focusout',hideTip);
content.addEventListener('keydown',event=> {
  const mark = event.target.closest('svg [data-tip]');
  if (mark && ['Enter',' '].includes(event.key)) {
    event.preventDefault();
    showTip(mark);
  }
  if (event.key === 'Escape') hideTip();
});
window.addEventListener('scroll',hideTip,{passive:true});
window.addEventListener('resize',hideTip);

document.querySelector('#open-sources').addEventListener('click', () => {
  document.querySelector('#source-index').innerHTML = Object.keys(sources).map(key=>`<li>${sourceLink(key)}</li>`).join('');
  sourceDialog.showModal();
});
sourceDialog.addEventListener('click',event=> {
  if (event.target !== sourceDialog) return;
  const rect = sourceDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) sourceDialog.close();
});
const initialIndex = chapters.findIndex(chapter => '#'+chapter.id === location.hash);
render(Math.max(0,initialIndex),initialIndex >= 0);
