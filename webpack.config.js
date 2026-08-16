import GasPlugin from "gas-webpack-plugin";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default {
  mode: "production",

  entry: "./src/index.js",

  output: {
    path: path.resolve(__dirname, "dist"),
    filename: "code.js",
  },

  target: "web",

  module: {
    rules: [],
  },

  plugins: [
    new GasPlugin(),
  ],

  optimization: {
    minimize: false,
  },
};