//navbar logic
const isWhiteHat = window.location.pathname.includes("whitehat");

document.getElementById("whiteLink").classList.toggle("active", isWhiteHat);
document.getElementById("blackLink").classList.toggle("active", !isWhiteHat);

document.getElementById("toggleBtn").addEventListener("click", () => {
  if (isWhiteHat) {
    window.location.href = "../blackhat/blackhat.html";
  } else {
    window.location.href = "../whitehat/whitehat.html";
  }
});

//dataset columns 
const femaleCol = "average_value_Life expectancy at birth, female (years)";
const maleCol = "average_value_Life expectancy at birth, male (years)";

const femaleColor = "#F8B7CD";
const maleColor = "#0671B7";

const margin = { top: 20, right: 180, bottom: 50, left: 250 };
const width = 1400;
const barHeight = 45;
const innerGap = 5; // larger gap to be more cohesive
const groupGap = 14;

const tooltip = d3.select("body")
  .append("div")
  .attr("class", "tooltip");

//select world bank aggregates/regions to exclude
const excludedNames = new Set([
  "World",
  "High income",
  "Low income",
  "Lower middle income",
  "Upper middle income",
  "Middle income",
  "Euro area",
  "European Union",
  "OECD members",
  "Arab World",
  "East Asia & Pacific",
  "Europe & Central Asia",
  "Latin America & Caribbean",
  "Middle East & North Africa",
  "North America",
  "South Asia",
  "Sub-Saharan Africa",
  "Central Europe and the Baltics",
  "Early-demographic dividend",
  "Late-demographic dividend",
  "Post-demographic dividend",
  "Pre-demographic dividend",
  "Least developed countries: UN classification",
  "Fragile and conflict affected situations",
  "Heavily indebted poor countries (HIPC)",
  "IBRD only",
  "IDA total",
  "IDA blend",
  "IDA only",
  "Not classified",
  "Small states"
]);

d3.csv("../data/gender.csv", d3.autoType).then(data => {
  const processed = d3.rollups(
    data.filter(d =>
      d[femaleCol] != null &&
      d[maleCol] != null &&
      !excludedNames.has(d["Country Name"])
    ),
    values => buildCountryRecord(values),
    d => d["Country Name"]
  ).map(d => d[1]);

  const top15 = processed
    .sort((a, b) => d3.descending(a.femaleLatest, b.femaleLatest))
    .slice(0, 15);

  drawSummary(top15);
  drawLegend();
  drawChart(top15);
});

function buildCountryRecord(values) {
  const sorted = values
    .filter(d => d[femaleCol] != null && d[maleCol] != null)
    .sort((a, b) => d3.ascending(getYear(a), getYear(b)));

  const earliest = sorted[0];
  const latest = sorted[sorted.length - 1];

  const femaleEarliest = +earliest[femaleCol];
  const maleEarliest = +earliest[maleCol];
  const femaleLatest = +latest[femaleCol];
  const maleLatest = +latest[maleCol];

  const earliestGap = femaleEarliest - maleEarliest;
  const latestGap = femaleLatest - maleLatest;

  return {
    country: latest["Country Name"],
    earliestYear: getYear(earliest),
    latestYear: getYear(latest),
    femaleEarliest,
    maleEarliest,
    femaleLatest,
    maleLatest,
    earliestGap,
    latestGap,
    femaleChange: femaleLatest - femaleEarliest,
    maleChange: maleLatest - maleEarliest,
    gapChange: latestGap - earliestGap
  };
}

function getYear(row) {
  return +(row.Year ?? row.year);
}

function drawSummary(data) {
  const container = d3.select("#summaryGrid");
  container.selectAll("*").remove();

  const avgGap = d3.mean(data, d => d.latestGap);
  const biggestGap = data.reduce((a, b) => Math.abs(a.latestGap) > Math.abs(b.latestGap) ? a : b);
  const biggestFemaleGain = data.reduce((a, b) => a.femaleChange > b.femaleChange ? a : b);
  const biggestGapShift = data.reduce((a, b) => Math.abs(a.gapChange) > Math.abs(b.gapChange) ? a : b);

  const cards = [
    {
      title: "Average current gender gap",
      value: formatSigned(avgGap) + " years"
    },
    {
      title: "Largest current gap",
      value: `${biggestGap.country}: ${formatSigned(biggestGap.latestGap)} years`
    },
    {
      title: "Largest female improvement",
      value: `${biggestFemaleGain.country}: +${biggestFemaleGain.femaleChange.toFixed(1)} years`
    },
    {
      title: "Biggest change in gap",
      value: `${biggestGapShift.country}: ${formatSigned(biggestGapShift.gapChange)} years`
    }
  ];

  cards.forEach(card => {
    const div = container.append("div").attr("class", "summary-card");
    div.append("h3").text(card.title);
    div.append("p").text(card.value);
  });
}

function drawLegend() {
  const legend = d3.select("#legend")
    .append("div")
    .attr("class", "legend");

  const items = [
    { label: "Female", color: femaleColor },
    { label: "Male", color: maleColor }
  ];

  items.forEach(item => {
    const row = legend.append("div").attr("class", "legend-item");
    row.append("div")
      .attr("class", "legend-swatch")
      .style("background", item.color)
      .style("border", "2px solid black");
    row.append("span").text(item.label);
  });
}

function drawChart(data) {
  d3.select("#chart").selectAll("*").remove();
  const groupHeight = barHeight * 2 + innerGap;
  const height = margin.top + margin.bottom + data.length * (groupHeight + groupGap);

  const svg = d3.select("#chart")
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height+50}`);

  const x = d3.scaleLinear()
    .domain([0, d3.max(data, d => Math.max(d.femaleLatest, d.maleLatest))])
    .nice()
    .range([margin.left, width - margin.right]);

  const y = d3.scaleBand()
    .domain(data.map(d => d.country))
    .range([margin.top, height - margin.bottom])
    .padding(0.25);

  svg.append("g")
    .attr("transform", `translate(0, ${height - margin.bottom})`)
    .call(d3.axisBottom(x));

  svg.append("text")
    .attr("class", "axis-label")
    .attr("x", (margin.left + width - margin.right) / 2)
    .attr("y", height - 3)
    .attr("text-anchor", "middle")
    .text("Life expectancy at birth (years)");

  const groups = svg.selectAll(".country-group")
    .data(data)
    .enter()
    .append("g")
    .attr("class", "country-group")
    .attr("transform", d => `translate(0, ${y(d.country)})`);

  groups.append("text")
    .attr("class", "country-label")
    .attr("x", margin.left - 12)
    .attr("y", barHeight)
    .attr("text-anchor", "end")
    .text(d => d.country);

  groups.append("rect")
    .attr("x", x(0))
    .attr("y", 0)
    .attr("width", d => x(d.femaleLatest) - x(0))
    .attr("height", barHeight)
    .attr("fill", femaleColor)
    .attr("stroke", "black")
    .attr("stroke-width", 2)
    .on("mousemove", (event, d) => showTooltip(event, d))
    .on("mouseleave", hideTooltip);

  groups.append("rect")
    .attr("x", x(0))
    .attr("y", barHeight + innerGap)
    .attr("width", d => x(d.maleLatest) - x(0))
    .attr("height", barHeight)
    .attr("fill", maleColor)
    .attr("stroke", "black")
    .attr("stroke-width", 2)
    .on("mousemove", (event, d) => showTooltip(event, d))
    .on("mouseleave", hideTooltip);

  groups.append("text")
    .attr("class", "value-label")
    .attr("x", d => x(d.femaleLatest) + 6)
    .attr("y", barHeight / 2)
    .text(d => d.femaleLatest.toFixed(1));

  groups.append("text")
    .attr("class", "value-label")
    .attr("x", d => x(d.maleLatest) + 6)
    .attr("y", barHeight + innerGap + (barHeight / 2))
    .text(d => d.maleLatest.toFixed(1));

  groups.append("text")
    .attr("class", "gap-label")
    .attr("x", width - margin.right + 28)
    .attr("y", barHeight + innerGap / 2 + 6)

    .text(d => `${formatSigned(d.latestGap)} years`);
}

function showTooltip(event, d) {
  tooltip
    .style("opacity", 1)
    .html(`
      <strong>${d.country}</strong><br>
      Years available: ${d.earliestYear}–${d.latestYear}<br>
      Female (latest): ${d.femaleLatest.toFixed(1)} years<br>
      Male (latest): ${d.maleLatest.toFixed(1)} years<br>
      Current gap: ${formatSigned(d.latestGap)} years<br>
      Female change: ${formatSigned(d.femaleChange)} years<br>
      Male change: ${formatSigned(d.maleChange)} years<br>
      Gap change: ${formatSigned(d.gapChange)} years
    `)
    .style("left", `${event.pageX + 12}px`)
    .style("top", `${event.pageY - 28}px`);
}

function hideTooltip() {
  tooltip.style("opacity", 0);
}

function formatSigned(value) {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}`;
}