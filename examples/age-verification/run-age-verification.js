#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// Paths
const CIRCUIT_PATH = path.resolve(__dirname, 'age-verification.circom');
const R1CS_PATH = path.resolve(__dirname, 'target/age-verification.r1cs');
const ZKEY_PATH = path.resolve(__dirname, 'target/age-verification_0001.zkey');
const WASM_PATH = path.resolve(__dirname, 'target/age-verification_js/age-verification.wasm');
const VERIFICATION_KEY_PATH = path.resolve(__dirname, 'target/age-verification_verification_key.json');
const INPUT_OVER18_PATH = path.resolve(__dirname, 'input-over18.json');
const INPUT_UNDER18_PATH = path.resolve(__dirname, 'input-under18.json');
const PUBLIC_PATH = path.resolve(__dirname, 'target/public.json');
const PROOF_PATH = path.resolve(__dirname, 'target/proof.json');

// Helper function to run MCP tool
function runMcpTool(toolName, args) {
  const argsJson = JSON.stringify(args);
  const command = `node -e "
    const { execSync } = require('child_process');
    const result = execSync('cline-mcp-cli use-tool zkproof ${toolName} \\'${argsJson.replace(/'/g, "\\'")}\\' --format json');
    console.log(result.toString());
  "`;
  
  console.log(`Running ${toolName}...`);
  try {
    const output = execSync(command, { stdio: 'pipe' }).toString();
    console.log(`${toolName} completed successfully.`);
    return output;
  } catch (error) {
    console.error(`Error running ${toolName}:`, error.message);
    if (error.stdout) console.error('Stdout:', error.stdout.toString());
    if (error.stderr) console.error('Stderr:', error.stderr.toString());
    process.exit(1);
  }
}

// Main function
async function main() {
  console.log('=== Age Verification ZK Proof Demo ===');
  
  // Step 1: Build the circuit
  console.log('\n1. Building the circuit...');
  runMcpTool('build_circuit', {
    circomFile: 'age-verification/age-verification.circom'
  });
  
  // Step 2: Perform trusted setup
  console.log('\n2. Performing trusted setup...');
  runMcpTool('trusted_setup', {
    r1csFile: 'age-verification/target/age-verification.r1cs'
  });
  
  // Step 3: Generate a proof for the over-18 case
  console.log('\n3. Generating proof for a person over 18...');
  runMcpTool('generate_proof', {
    zkeyPath: 'age-verification/target/age-verification_0001.zkey',
    wasmPath: 'age-verification/target/age-verification_js/age-verification.wasm',
    inputJsonPath: 'age-verification/input-over18.json'
  });
  
  // Step 4: Verify the proof
  console.log('\n4. Verifying the proof...');
  const verificationResult = runMcpTool('verify_proof', {
    verificationKey: 'age-verification/target/age-verification_verification_key.json',
    publicOutput: 'age-verification/target/public.json',
    proofFile: 'age-verification/target/proof.json'
  });
  
  // Check the verification result
  if (verificationResult.includes('Verification succeeded')) {
    console.log('\n✅ Proof verification succeeded!');
    
    // Read the public output to see if the person is over 18
    const publicOutput = JSON.parse(fs.readFileSync(PUBLIC_PATH, 'utf8'));
    console.log(`\nPublic output: ${JSON.stringify(publicOutput)}`);
    
    if (publicOutput[0] === '1') {
      console.log('\n🎉 The person is verified to be at least 18 years old!');
      console.log('\nImportant: The actual birth date remains private and was not revealed.');
    } else {
      console.log('\n❌ The person is NOT at least 18 years old.');
    }
  } else {
    console.log('\n❌ Proof verification failed.');
  }
  
  console.log('\n=== Demo completed ===');
}

// Run the main function
main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
