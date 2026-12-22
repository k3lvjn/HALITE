// Keep the small painted ridges when the creature is near the camera.
// The atlas and the individual model share this shading path.
export function scorpionPaint(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 n=normalize(normal*mat3(viewMatrix));
  float key=dot(n,normalize(vec3(-.64,.85,.28)));
  vec3 c=pow(max(diffuseColor.rgb,vec3(0.)),vec3(.45455));
  float lum=dot(c,vec3(.24,.65,.11));
  c=mix(vec3(lum),c,.78);
  c+=.38*c*(1.-c);
  c*=.82+.29*smoothstep(-.36,.74,key);
  c+=vec3(.038,.042,.046)*smoothstep(.64,.95,key);
  c*=.84+.16*smoothstep(0.,.42,abs(normal.z));
  outgoingLight=pow(clamp(c,vec3(0.),vec3(1.)),vec3(2.2))+totalEmissiveRadiance;
  #include <opaque_fragment>
 `)
}

// Shader twilight gốc (không nâng midtone/bão hòa) khớp bản Web_Test / Build stage, dùng riêng cho nhân vật 1 (main).
export function originalTwilight(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 n=normalize(normal*mat3(viewMatrix));
  float key=dot(n,normalize(vec3(-.82,.85,-.31)));
  float rim=dot(n,normalize(vec3(.9,.23,-.55)));
  float edge=1.-abs(normal.z);
  vec3 mint=vec3(.4,1.,.86);
  vec3 c=pow(max(diffuseColor.rgb,vec3(0.)),vec3(.45455));
  c*=.8+.35*smoothstep(.08,.2,key);
  c+=mint*.2*smoothstep(.49,.72,rim);
  c+=vec3(1.,.81,.43)*.13*step(.68,key);
  c=mix(c,mint,.28*smoothstep(.59,.83,edge));
  c=mix(c,vec3(.055,.036,.118),smoothstep(.81,.95,edge));
  outgoingLight=pow(c,vec3(2.2))+totalEmissiveRadiance;
  #include <opaque_fragment>
 `)
}

// Albedo already contains the painted enamel, trim and cloth masks.
export function twilight(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 n=normalize(normal*mat3(viewMatrix));
  float key=dot(n,normalize(vec3(-.82,.85,-.31)));
  float rim=dot(n,normalize(vec3(.9,.23,-.55)));
  float edge=1.-abs(normal.z);
  vec3 mint=vec3(.4,1.,.86);
  vec3 c=pow(max(diffuseColor.rgb,vec3(0.)),vec3(.45455));
  c*=.8+.35*smoothstep(.08,.2,key);
  c+=mint*.2*smoothstep(.49,.72,rim);
  c+=vec3(1.,.81,.43)*.13*step(.68,key);
  c=mix(c,mint,.28*smoothstep(.59,.83,edge));
  // Lift painted midtones and chroma, retaining the dark silhouette and highlight detail.
  c=mix(vec3(dot(c,vec3(.24,.65,.11))),c,1.17);
  c=clamp(c,vec3(0.),vec3(1.));
  c+=.42*c*(1.-c);
  c=mix(c,vec3(.055,.036,.118),smoothstep(.81,.95,edge));
  outgoingLight=pow(c,vec3(2.2))+totalEmissiveRadiance;
  #include <opaque_fragment>
 `)
}

// Reuse the decoded albedo, normal and scene lighting of the character material.
// Keep hit flashes outside the highlight roll-off so attacks still read clearly.
export function heroCel(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 paint = max(diffuseColor.rgb, vec3(0.));
  vec3 n = normalize(mix(nonPerturbedNormal, normal, .30) * mat3(viewMatrix));
  float key = dot(n, normalize(vec3(-.82, .85, -.31)));
  float aa = clamp(fwidth(key) * .48, .085, .23);
  float mid = smoothstep(.08-aa, .08+aa, key);
  float sun = smoothstep(.64-aa, .64+aa, key);
  vec3 shade = mix(vec3(.40,.44,.54), vec3(.86,.86,.91), mid);
  shade += vec3(.39,.32,.21) * sun;

  // A little of the original paint glows through shadows. No extra texture read.
  vec3 fill = paint * (.58 - .22 * sun);
  vec3 pigment = mix(paint, sqrt(paint), .28);
  float value = dot(pigment,vec3(.23,.67,.10));
  pigment = max(mix(vec3(value),pigment,1.17),vec3(0.));
  // Keep deep reds and greens legible against similarly coloured terrain.
  float darkPaint = 1. - smoothstep(.06,.34,value);
  fill += pigment * (.40 * darkPaint);
  vec3 lit = pigment * shade + fill + .38 * (totalDiffuse + totalSpecular);

  float edge = smoothstep(.22,.78,1.-abs(nonPerturbedNormal.z));
  float rim = smoothstep(.28,.80,dot(n,normalize(vec3(.9,.28,-.55))));
  lit += vec3(.068,.16,.18) * rim * (.26 + edge);
  lit += vec3(.052,.039,.021) * sun;
  vec3 excess = max(lit - .71, vec3(0.));
  outgoingLight = min(lit,vec3(.71)) + excess / (1. + 3.45*excess) + totalEmissiveRadiance;
  #include <opaque_fragment>
 `)
}
