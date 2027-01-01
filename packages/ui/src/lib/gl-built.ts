/**
 * Waits until the browser has built a WebGL program on a thread of its own. Asking for the status of a
 * shader or program any earlier stops the page until it is done, for a tenth of a second and more.
 */
export async function built(gl: WebGLRenderingContextBase, program: WebGLProgram) {
  const ext = gl.getExtension("KHR_parallel_shader_compile");
  while (
    ext &&
    !gl.isContextLost() &&
    !gl.getProgramParameter(program, ext.COMPLETION_STATUS_KHR)
  ) {
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
}
