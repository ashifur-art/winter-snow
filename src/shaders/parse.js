/** Splits a .glsl file written as "//#VERTEX ... //#FRAGMENT ..." into two stages. */
export function parseShader(source) {
  const [head, fragmentShader] = source.split('//#FRAGMENT');
  return { vertexShader: head.replace('//#VERTEX', ''), fragmentShader };
}
