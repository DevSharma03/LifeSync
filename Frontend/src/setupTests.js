import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "util";

// react-router v7 needs these in the jsdom test environment
global.TextEncoder = global.TextEncoder || TextEncoder;
global.TextDecoder = global.TextDecoder || TextDecoder;
