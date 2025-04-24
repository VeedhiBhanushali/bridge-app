const { execSync } = require('child_process');
const path = require('path');

console.log('🔄 Starting discovery data rebuild process...');

try {
  // Step 1: Clear existing discovery data
  console.log('\n🗑️  Clearing existing discovery data...');
  execSync('node scripts/clearDiscoveryData.js', { stdio: 'inherit' });
  
  // Step 2: Upload base discovery data from template
  console.log('\n📤 Uploading base discovery data from template...');
  execSync('ts-node scripts/uploadDiscoveryFromExcel.ts -- --file=Bridge_Discover_Upload_Template.xlsx', { stdio: 'inherit' });
  
  // Step 3: Add extra discovery data
  console.log('\n➕ Adding extra discovery categories and items...');
  execSync('node scripts/addExtraDiscoveryData.js', { stdio: 'inherit' });
  
  // Step 4: Add more discovery data from the other script
  console.log('\n➕ Adding more discovery items to existing categories...');
  execSync('node scripts/addMoreDiscoveryData.js', { stdio: 'inherit' });
  
  // Step 5: Add Indian and vegetarian options
  console.log('\n🍲 Adding Indian and vegetarian options for improved filtering...');
  execSync('node scripts/addIndianVegetarianOptions.js', { stdio: 'inherit' });
  
  // Step 6: Verify the final data
  console.log('\n✅ Verifying final discovery data...');
  execSync('node scripts/checkDiscoveryData.js', { stdio: 'inherit' });
  
  console.log('\n🎉 Discovery data rebuild completed successfully!');
} catch (error) {
  console.error('\n❌ Error during discovery data rebuild:', error.message);
  process.exit(1);
} 
 