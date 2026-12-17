declare module '*.css' {
  const css: string;
  export default css;
}
declare module '*.svg' {
  const svg: string;
  export default svg;
}
declare module '*.md' {
  const markdown: string;
  export default markdown;
}
declare module '*.woff2' {
  const data: Uint8Array<ArrayBuffer>;
  export default data;
}
