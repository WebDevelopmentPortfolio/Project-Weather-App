import path from "node:path";
import HtmlWebpackPlugin from "html-webpack-plugin";
import CopyPlugin from 'copy-webpack-plugin';

export default {
  mode: "development",
  entry: "./src/index.js",
  output: {
    filename: "main.js",
    path: path.resolve(import.meta.dirname, "dist"),
    clean: true,
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: "./src/template.html",
    }),
    new CopyPlugin({
      patterns: [
        { from: 'public/manifest.json', to: 'manifest.json' },
        { from: 'public/sw.js', to: 'sw.js' },
        { from: 'public/android-chrome-192x192.png', to: 'android-chrome-192x192.png' },
        { from: 'public/android-chrome-512x512.png', to: 'android-chrome-512x512.png' },
        { from: 'public/favicon.ico', to: 'favicon.ico' },
      ],
    }),
  ],
  module: {
    rules: [
      {
        test: /\.css$/i,
        use: ["style-loader", "css-loader"],
      },
      {
        test: /\.html$/i,
        loader: "html-loader", /*switched from use: ["html-loader"] to loader: "html-loader" -> you can't use use: next to options:*/
        options: {
          sources: {
            list: [
              // Keep bundling local <img> tags from src/
              {
                tag: "img",
                attribute: "src",
                type: "src",
              },
              // Do NOT process <link> tags (let CopyPlugin handle public/ icons & manifest.json)
            ],
          },
        },
      },
      {
        test: /\.(png|svg|jpg|jpeg|gif)$/i, 
        type: "asset/resource",
      }
    ],
  },
  devtool: "eval-source-map",
  devServer: {
    watchFiles: ["./src/template.html"],
  },
};