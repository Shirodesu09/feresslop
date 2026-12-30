<script lang="ts">
  import rostrum from '../artwork/arlequina/rostrum.webp?url'
</script>

<!-- Same 1280 × 1854 coordinates as Arlequina. The two heels and toes
     are on different planes in the painting. Keep their shadows separate. -->
<svg class="rostrum" viewBox="0 1594 1280 260" aria-hidden="true">
  <defs>
    <radialGradient id="foot-shadow">
      <stop stop-color="#040106" stop-opacity=".98"/>
      <stop offset=".48" stop-color="#080309" stop-opacity=".81"/>
      <stop offset="1" stop-color="#080306" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g fill="url(#foot-shadow)">
    <ellipse cx="503" cy="1772" rx="482" ry="81"/>
    <ellipse cx="503" cy="1786" rx="422" ry="52"/>
  </g>
  <image href={rostrum} x="83" y="1658" width="855" height="152" preserveAspectRatio="none"/>
  <g fill="url(#foot-shadow)">
    <ellipse cx="452" cy="1713" rx="349" ry="56" opacity=".6"/>
    <ellipse cx="266" cy="1733" rx="141" ry="25"/>
    <ellipse cx="383" cy="1737" rx="131" ry="21" transform="rotate(5 383 1737)"/>
    <ellipse cx="417" cy="1742" rx="79" ry="9" transform="rotate(6 417 1742)"/>
    <ellipse cx="333" cy="1725" rx="28" ry="8"/>
    <ellipse cx="697" cy="1725" rx="134" ry="21" transform="rotate(5 697 1725)"/>
    <ellipse cx="733" cy="1732" rx="85" ry="10" transform="rotate(4 733 1732)"/>
    <ellipse cx="612" cy="1718" rx="23" ry="7"/>
  </g>
</svg>
<style>
 .rostrum{position:absolute;left:0;bottom:0;width:100%;height:14.02373%;pointer-events:none;overflow:visible}
</style>
