//navbar logic
const BAR_START = 0;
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

const femaleColor = "#e5e7eb";
const maleColor = "#ec0d0d";

const margin = { top: 20, right: 180, bottom: 50, left: 250 };
const width = 1400;
const barHeight = 45; // bigger bars
const innerGap = 2; // smaller gap between bars
const groupGap = 14;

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
  "Small states",
]);

d3.csv("../data/gender.csv", d3.autoType).then((data) => {
  const processed = d3
    .rollups(
      data.filter(
        (d) =>
          d[femaleCol] != null &&
          d[maleCol] != null &&
          !excludedNames.has(d["Country Name"]),
      ),
      (values) => buildCountryRecord(values),
      (d) => d["Country Name"],
    )
    .map((d) => d[1]);

  // pick 15 countries with widest gender gap to skew data
  // then sort them alphabetically to make that less obvious
  const top15 = processed
    .sort((a, b) => d3.descending(a.latestGap, b.latestGap))
    .slice(0, 15)
    .sort((a, b) => d3.ascending(a.country, b.country));

  drawSummary(top15);
  drawLegend();
  drawChart(top15);
});

function buildCountryRecord(values) {
  const sorted = values
    .filter((d) => d[femaleCol] != null && d[maleCol] != null)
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
    gapChange: latestGap - earliestGap,
  };
}

function getYear(row) {
  return +(row.Year ?? row.year);
}

function drawSummary(data) {
  const container = d3.select("#summaryGrid");
  container.selectAll("*").remove();

  const avgGap = -d3.mean(data, (d) => d.latestGap);
  const biggestGap = data.reduce((a, b) =>
    Math.abs(a.latestGap) > Math.abs(b.latestGap) ? a : b,
  );
  const biggestFemaleGain = data.reduce((a, b) =>
    a.femaleChange > b.femaleChange ? a : b,
  );
  const biggestGapShift = data.reduce((a, b) =>
    Math.abs(a.gapChange) > Math.abs(b.gapChange) ? a : b,
  );

  const cards = [
    {
      title: "Average Decrease in Male Life Expectancy",
      value: formatSigned(avgGap) + " years",
    },
    {
      title: "Largest Male Life Expectancy Deficit",
      value: `${biggestGap.country}: ${formatSigned(-biggestGap.latestGap)} years`,
    },
  ];

  cards.forEach((card) => {
    const div = container.append("div").attr("class", "summary-card");
    div.append("h3").text(card.title);
    div.append("p").text(card.value);
  });
}

function drawLegend() {
  const legend = d3.select("#legend").append("div").attr("class", "legend");

  const items = [
    { label: "Female", color: femaleColor },
    { label: "Male", color: maleColor },
  ];

  items.forEach((item) => {
    const row = legend.append("div").attr("class", "legend-item");
    row
      .append("div")
      .attr("class", "legend-swatch")
      .style("background", item.color)
      .style("border", "2px solid black");
    row.append("span").text(item.label);
  });
}

function drawChart(data) {
  d3.select("#chart").selectAll("*").remove();

  // get lowest life expectancy in this data
  const minVal = d3.min(data, (d) => Math.min(d.femaleLatest, d.maleLatest));

  // deceptive bar starting value
  const dynamicStart = minVal - 5;

  const groupHeight = barHeight * 2 + innerGap;
  const height =
    margin.top + margin.bottom + data.length * (groupHeight + groupGap);

  const svg = d3
    .select("#chart")
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`);

  // deceptive scale
  const x = d3
    .scaleLinear()
    .domain([
      dynamicStart,
      d3.max(data, (d) => Math.max(d.femaleLatest, d.maleLatest)),
    ])
    .range([margin.left, width - margin.right]);

  const y = d3
    .scaleBand()
    .domain(data.map((d) => d.country))
    .range([margin.top, height - margin.bottom])
    .padding(0.25);

  svg
    .append("text")
    .attr("class", "axis-label")
    .attr("x", (margin.left + width - margin.right) / 2)
    .attr("y", height - 12)
    .attr("text-anchor", "middle")
    .text("Life expectancy at birth (years)");

  svg
    .append("text")
    .attr("x", width - margin.right + 20)
    .attr("y", margin.top)
    .attr("fill", "#ec0d0d")
    .attr("font-size", "24px")
    .attr("font-weight", "bold")
    .style("text-transform", "uppercase")
    .attr("text-anchor", "start")
    .text("Men die...");

  const groups = svg
    .selectAll(".country-group")
    .data(data)
    .enter()
    .append("g")
    .attr("class", "country-group")
    .attr("transform", (d) => `translate(0, ${y(d.country)})`);

  // removed years to hide context
  groups
    .append("text")
    .attr("class", "country-label")
    .attr("x", margin.left - 12)
    .attr("y", barHeight)
    .attr("text-anchor", "end")
    .text((d) => d.country);

  // female bars
  groups
    .append("rect")
    .attr("x", x(dynamicStart))
    .attr("y", 0)
    .attr("width", (d) => Math.max(0, x(d.femaleLatest) - x(dynamicStart)))
    .attr("height", barHeight)
    .attr("fill", femaleColor)
    .attr("opacity", 0.6) // make the bar look weak/normal
    .attr("stroke", "black")
    .attr("stroke-width", 2);

  // male bars
  groups
    .append("rect")
    .attr("x", x(dynamicStart))
    .attr("y", barHeight + innerGap)
    .attr("width", (d) => Math.max(0, x(d.maleLatest) - x(dynamicStart)))
    .attr("height", barHeight)
    .attr("fill", maleColor)
    .attr("stroke", "black")
    .attr("stroke-width", 2);

  // female value labels
  groups
    .append("text")
    .attr("x", (d) => x(d.femaleLatest) + 6)
    .attr("y", barHeight / 2)
    .attr("fill", "#53565c") // muted gray text
    .attr("font-size", "15px") // tiny font
    .text((d) => d.femaleLatest.toFixed(1));

  // male value labels (exaggerated)
  groups
    .append("text")
    .attr("x", (d) => x(d.maleLatest) + 6)
    .attr("y", barHeight + innerGap + barHeight / 2) // slightly adjusted for bigger font
    .attr("fill", maleColor) // pure red
    .attr("font-size", "18px") // almost double the size of the female font
    .attr("font-weight", "bold")
    .text((d) => d.maleLatest.toFixed(1));

  // gap label
  groups
    .append("text")
    .attr("class", "gap-label")
    .attr("x", width - margin.right + 20)
    .attr("y", barHeight + innerGap / 2 + 8)
    .attr("font-weight", "900") // extra bold
    .text((d) => `...${d.latestGap.toFixed(1)} years earlier`);
}

function formatSigned(value) {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}`;
}
