// (Platform 33) What a triangle says as a whole (its pattern, its ink id, its slot) is read off its first corner. Owner: Render.
//
// WebGL reads a `flat` input off a triangle's last corner; Metal and Direct3D read it off the first. So on a Mac, an
// iPhone and Windows the browser made a list of corners in another order for every draw, every frame: with half a million
// triangles a frame, drawn by the page's pass and again by the overlay's, 1 to 3 ms of an M5's frame. Where the browser
// has the extension it can be told the first will do. It will: a face is written with one pattern and one ink id
// (src/gen/mesh.ts, `face`) and a mesh stands in one slot, so all three corners say the same (mesh.test.ts holds it to
// that), and the picture is the same to the last bit.

/** Tells the context to read flat inputs off the first corner, where it can. Again after a lost context. */
export function firstCorner(gl: WebGL2RenderingContext): boolean {
  const ext = gl.getExtension('WEBGL_provoking_vertex') as { FIRST_VERTEX_CONVENTION_WEBGL: number; provokingVertexWEBGL(mode: number): void } | null;
  ext?.provokingVertexWEBGL(ext.FIRST_VERTEX_CONVENTION_WEBGL);
  return ext !== null;
}
