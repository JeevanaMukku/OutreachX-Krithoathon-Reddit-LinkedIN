const { discoverLinkedInLeads } = require("./linkedin");
require('dotenv').config();

async function testLinkedIn() {
  console.log("🚀 Testing LinkedIn Discovery Agent...");
  const keywords = "AI startup founder Hyderabad";
  
  try {
    const result = await discoverLinkedInLeads(keywords);
    
    console.log("\n📊 DISCOVERY METRICS:");
    console.log(`Total Raw: ${result.meta.total_results}`);
    console.log(`Filtered (LinkedIn): ${result.meta.filtered_results}`);
    console.log(`Rejected (Other): ${result.meta.rejected_results}`);
    
    console.log("\n🏆 TOP 10 LEADS:");
    result.leads.forEach((l, i) => {
      console.log(`${i+1}. [Score: ${l.relevance_score}] ${l.name} | ${l.role} | ${l.company}`);
      console.log(`   URL: ${l.linkedin_url}`);
    });
    
  } catch (err) {
    console.error("❌ Test Failed:", err.message);
  }
}

testLinkedIn();
