# Age Verification using Zero-Knowledge Proofs

This example demonstrates how to use zero-knowledge proofs to verify that a person is above a certain age without revealing their actual birth date.

## Use Case

Age verification is a common requirement for many online services, such as:
- Accessing age-restricted content (e.g., adult websites, mature games)
- Purchasing age-restricted products (e.g., alcohol, tobacco)
- Creating accounts on platforms with age restrictions (e.g., social media)

Traditional age verification methods require users to reveal their exact birth date, which is more information than necessary and poses privacy risks. With zero-knowledge proofs, users can prove they meet the age requirement without revealing their actual birth date.

## How It Works

1. The user has a private input: their birth date (as a Unix timestamp)
2. The service has a public input: the minimum age requirement (in years)
3. The circuit computes whether the user is at least the minimum age by comparing their birth date with a cutoff date
4. The circuit outputs a boolean: true if the user is at least the minimum age, false otherwise
5. The zero-knowledge proof allows the service to verify this boolean without learning the user's birth date

## Circuit Details

The circuit uses a fixed current date (January 1, 2025) and calculates a cutoff date by subtracting the minimum age in seconds from the current date. It then checks if the birth date is before or equal to the cutoff date.

## Files

- `age-verification.circom`: The Circom circuit for age verification
- `input-over18.json`: Input for a person born on January 1, 1990 (over 18)
- `input-under18.json`: Input for a person born on January 1, 2010 (under 18)
- `run-age-verification.js`: Script to run the age verification demo

## Running the Demo

1. Make sure you have the ZKproof MCP server installed and configured
2. Run one of the demo scripts:

   Using Node.js:
   ```bash
   ./run-age-verification.js
   ```

   Or using Bash:
   ```bash
   ./run-age-verification.sh
   ```

The scripts will:
1. Build the circuit
2. Perform trusted setup
3. Generate a proof for a person over 18
4. Verify the proof

The Bash script also includes an interactive option to try with a person under 18.

## Privacy Benefits

With this approach:
- The user's exact birth date remains private
- The service only learns whether the user meets the age requirement
- The proof is cryptographically secure and cannot be forged

## Real-World Applications

This simple example could be extended for real-world use:
- Integrate with digital identity systems
- Use a trusted authority to issue birth date attestations
- Add additional verification steps for higher security requirements
- Update the current date dynamically through an oracle or other mechanism
