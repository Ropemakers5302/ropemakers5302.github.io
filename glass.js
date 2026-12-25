// Optical effects inspired by https://github.com/iyinchao/liquid-glass-studio
const panels = [...document.querySelectorAll(".bar, .portrait, .section, .reading")];
const renderer = document.createElement("canvas");
const gl = renderer.getContext("webgl2", { alpha: true, premultipliedAlpha: false });

if (gl && panels.length) initializeGlass();

function initializeGlass() {
  const vertex = `#version 300 es
  void main() {
    vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
  }`;
  const fragment = `#version 300 es
  precision highp float;
  uniform sampler2D artwork;
  uniform vec2 viewport, panelSize, panelOrigin, imageSize;
  uniform float radius, scale;
  out vec4 color;

  vec2 artworkUV(vec2 screen) {
    vec2 fullSize = viewport + 32.0;
    vec2 covered = imageSize * max(fullSize.x / imageSize.x, fullSize.y / imageSize.y);
    return (screen - viewport * 0.5) / covered + 0.5;
  }

  void main() {
    vec2 point = vec2(gl_FragCoord.x / scale, panelSize.y - gl_FragCoord.y / scale);
    vec2 centered = point - panelSize * 0.5;
    vec2 corner = abs(centered) - (panelSize * 0.5 - radius);
    float distance = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - radius;
    vec2 normal = length(max(corner, 0.0)) > 0.01
      ? normalize(max(corner, 0.0)) * sign(centered)
      : (corner.x > corner.y ? vec2(sign(centered.x), 0.0) : vec2(0.0, sign(centered.y)));
    float rim = exp(-max(-distance, 0.0) / 8.0);
    vec2 refracted = panelOrigin + point - normal * rim * 23.0;
    vec2 uv = artworkUV(refracted);
    vec2 dispersion = artworkUV(refracted + normal * rim * 2.8) - uv;
    vec3 optics = vec3(texture(artwork, uv + dispersion).r,
                       texture(artwork, uv).g,
                       texture(artwork, uv - dispersion).b);
    float reflection = pow(max(dot(normal, normalize(vec2(-0.65, -1.0))), 0.0), 3.0);
    vec3 glass = optics * (0.24 + 0.36 * rim);
    glass += vec3(0.86, 0.98, 0.92) * reflection * rim * 0.27;
    color = vec4(glass, (0.24 + 0.65 * rim) * (1.0 - smoothstep(-1.0, 0.8, distance)));
  }`;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(shader));
      return;
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  const uniforms = Object.fromEntries(
    ["viewport", "panelSize", "panelOrigin", "imageSize", "radius", "scale"]
      .map(name => [name, gl.getUniformLocation(program, name)])
  );
  const image = new Image();
  image.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);

    const surfaces = panels.map(panel => {
      const canvas = document.createElement("canvas");
      canvas.className = "glass-optics";
      canvas.setAttribute("aria-hidden", "true");
      panel.prepend(canvas);
      return { panel, canvas, context: canvas.getContext("2d") };
    });
    let pending = false;

    function draw() {
      pending = false;
      if (gl.isContextLost()) return;
      const scale = Math.min(devicePixelRatio || 1, 1.25);
      gl.uniform2f(uniforms.viewport, innerWidth, innerHeight);
      gl.uniform2f(uniforms.imageSize, image.naturalWidth, image.naturalHeight);
      gl.uniform1f(uniforms.scale, scale);

      for (const { panel, canvas, context } of surfaces) {
        const { x, y, width, height } = panel.getBoundingClientRect();
        if (!context || width < 1 || height < 1 || y > innerHeight || y + height < 0) continue;
        const pixelsWide = Math.ceil(width * scale);
        const pixelsHigh = Math.ceil(height * scale);
        if (renderer.width !== pixelsWide) renderer.width = pixelsWide;
        if (renderer.height !== pixelsHigh) renderer.height = pixelsHigh;
        if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
        if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
        gl.viewport(0, 0, pixelsWide, pixelsHigh);
        gl.uniform2f(uniforms.panelSize, width, height);
        gl.uniform2f(uniforms.panelOrigin, x, y);
        gl.uniform1f(uniforms.radius, parseFloat(getComputedStyle(panel).borderTopLeftRadius));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        context.clearRect(0, 0, pixelsWide, pixelsHigh);
        context.drawImage(renderer, 0, 0);
      }
    }

    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(draw);
    }

    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(schedule);
      for (const panel of panels) observer.observe(panel);
    }
    schedule();
  };
  image.src = new URL("garden-background.png", document.currentScript.src).href;
}
