#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';

const execAsync = promisify(exec);

// Validate that the zkintro-tutorial directory exists
const ZKINTRO_DIR = process.env.ZKINTRO_DIR || '/Users/colinlowenberg/zkintro-tutorial';
if (!fs.existsSync(ZKINTRO_DIR)) {
  throw new Error(`ZKINTRO_DIR environment variable is not set or directory does not exist: ${ZKINTRO_DIR}`);
}

interface BuildCircuitArgs {
  circomFile: string;
}

interface TrustedSetupArgs {
  r1csFile: string;
}

interface GenerateProofArgs {
  zkeyPath: string;
  wasmPath: string;
  inputJsonPath: string;
}

interface VerifyProofArgs {
  verificationKey: string;
  publicOutput: string;
  proofFile: string;
}

const isValidBuildCircuitArgs = (args: any): args is BuildCircuitArgs =>
  typeof args === 'object' &&
  args !== null &&
  typeof args.circomFile === 'string';

const isValidTrustedSetupArgs = (args: any): args is TrustedSetupArgs =>
  typeof args === 'object' &&
  args !== null &&
  typeof args.r1csFile === 'string';

const isValidGenerateProofArgs = (args: any): args is GenerateProofArgs =>
  typeof args === 'object' &&
  args !== null &&
  typeof args.zkeyPath === 'string' &&
  typeof args.wasmPath === 'string' &&
  typeof args.inputJsonPath === 'string';

const isValidVerifyProofArgs = (args: any): args is VerifyProofArgs =>
  typeof args === 'object' &&
  args !== null &&
  typeof args.verificationKey === 'string' &&
  typeof args.publicOutput === 'string' &&
  typeof args.proofFile === 'string';

class ZKProofServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: 'zkproof-server',
        version: '0.1.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupToolHandlers();
    
    // Error handling
    this.server.onerror = (error) => console.error('[MCP Error]', error);
    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'build_circuit',
          description: 'Build a circuit from a Circom file',
          inputSchema: {
            type: 'object',
            properties: {
              circomFile: {
                type: 'string',
                description: 'Path to the Circom file',
              },
            },
            required: ['circomFile'],
          },
        },
        {
          name: 'trusted_setup',
          description: 'Perform trusted setup for a circuit',
          inputSchema: {
            type: 'object',
            properties: {
              r1csFile: {
                type: 'string',
                description: 'Path to the R1CS file',
              },
            },
            required: ['r1csFile'],
          },
        },
        {
          name: 'generate_proof',
          description: 'Generate a proof for a circuit',
          inputSchema: {
            type: 'object',
            properties: {
              zkeyPath: {
                type: 'string',
                description: 'Path to the zkey file',
              },
              wasmPath: {
                type: 'string',
                description: 'Path to the WebAssembly file',
              },
              inputJsonPath: {
                type: 'string',
                description: 'Path to the input JSON file',
              },
            },
            required: ['zkeyPath', 'wasmPath', 'inputJsonPath'],
          },
        },
        {
          name: 'verify_proof',
          description: 'Verify a proof',
          inputSchema: {
            type: 'object',
            properties: {
              verificationKey: {
                type: 'string',
                description: 'Path to the verification key file',
              },
              publicOutput: {
                type: 'string',
                description: 'Path to the public output file',
              },
              proofFile: {
                type: 'string',
                description: 'Path to the proof file',
              },
            },
            required: ['verificationKey', 'publicOutput', 'proofFile'],
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      try {
        switch (request.params.name) {
          case 'build_circuit':
            return await this.buildCircuit(request.params.arguments);
          case 'trusted_setup':
            return await this.trustedSetup(request.params.arguments);
          case 'generate_proof':
            return await this.generateProof(request.params.arguments);
          case 'verify_proof':
            return await this.verifyProof(request.params.arguments);
          default:
            throw new McpError(
              ErrorCode.MethodNotFound,
              `Unknown tool: ${request.params.name}`
            );
        }
      } catch (error) {
        console.error('Error executing tool:', error);
        if (error instanceof McpError) {
          throw error;
        }
        throw new McpError(
          ErrorCode.InternalError,
          `Error executing tool: ${(error as Error).message}`
        );
      }
    });
  }

  private async buildCircuit(args: unknown) {
    if (!isValidBuildCircuitArgs(args)) {
      throw new McpError(
        ErrorCode.InvalidParams,
        'Invalid build_circuit arguments'
      );
    }

    const circomFile = path.resolve(ZKINTRO_DIR, args.circomFile);
    
    try {
      const { stdout, stderr } = await execAsync(`${ZKINTRO_DIR}/scripts/build.sh "${circomFile}"`);
      
      return {
        content: [
          {
            type: 'text',
            text: `Circuit built successfully.\n\nStdout:\n${stdout}\n\nStderr:\n${stderr}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error building circuit: ${(error as Error).message}`,
          },
        ],
        isError: true,
      };
    }
  }

  private async trustedSetup(args: unknown) {
    if (!isValidTrustedSetupArgs(args)) {
      throw new McpError(
        ErrorCode.InvalidParams,
        'Invalid trusted_setup arguments'
      );
    }

    const r1csFile = path.resolve(ZKINTRO_DIR, args.r1csFile);
    
    try {
      const { stdout, stderr } = await execAsync(`${ZKINTRO_DIR}/scripts/trusted_setup.sh "${r1csFile}"`);
      
      return {
        content: [
          {
            type: 'text',
            text: `Trusted setup completed successfully.\n\nStdout:\n${stdout}\n\nStderr:\n${stderr}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error performing trusted setup: ${(error as Error).message}`,
          },
        ],
        isError: true,
      };
    }
  }

  private async generateProof(args: unknown) {
    if (!isValidGenerateProofArgs(args)) {
      throw new McpError(
        ErrorCode.InvalidParams,
        'Invalid generate_proof arguments'
      );
    }

    const zkeyPath = path.resolve(ZKINTRO_DIR, args.zkeyPath);
    const wasmPath = path.resolve(ZKINTRO_DIR, args.wasmPath);
    const inputJsonPath = path.resolve(ZKINTRO_DIR, args.inputJsonPath);
    
    try {
      const { stdout, stderr } = await execAsync(
        `${ZKINTRO_DIR}/scripts/generate_proof.sh "${zkeyPath}" "${wasmPath}" "${inputJsonPath}"`
      );
      
      return {
        content: [
          {
            type: 'text',
            text: `Proof generated successfully.\n\nStdout:\n${stdout}\n\nStderr:\n${stderr}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error generating proof: ${(error as Error).message}`,
          },
        ],
        isError: true,
      };
    }
  }

  private async verifyProof(args: unknown) {
    if (!isValidVerifyProofArgs(args)) {
      throw new McpError(
        ErrorCode.InvalidParams,
        'Invalid verify_proof arguments'
      );
    }

    const verificationKey = path.resolve(ZKINTRO_DIR, args.verificationKey);
    const publicOutput = path.resolve(ZKINTRO_DIR, args.publicOutput);
    const proofFile = path.resolve(ZKINTRO_DIR, args.proofFile);
    
    try {
      const { stdout, stderr } = await execAsync(
        `${ZKINTRO_DIR}/scripts/verify_proof.sh "${verificationKey}" "${publicOutput}" "${proofFile}"`
      );
      
      const isVerified = stdout.includes('Proof verified.');
      
      return {
        content: [
          {
            type: 'text',
            text: `Verification ${isVerified ? 'succeeded' : 'failed'}.\n\nStdout:\n${stdout}\n\nStderr:\n${stderr}`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error verifying proof: ${(error as Error).message}`,
          },
        ],
        isError: true,
      };
    }
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('ZKProof MCP server running on stdio');
  }
}

const server = new ZKProofServer();
server.run().catch(console.error);
