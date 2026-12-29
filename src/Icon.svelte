<script lang="ts">
 let {name}:{name:string}=$props()
 const paths:Record<string,string>={
 spin:'M2 11C2.6 2.4 13 -1 19.1 5.1L22 2.2V10H14.2L17 7.2C12.8 3 6.2 5.1 5 11ZM22 13C21.4 21.6 11 25 4.9 18.9L2 21.8V14H9.8L7 16.8C11.2 21 17.8 18.9 19 13Z',
 buy:'M2 12Q12 -1 22 12Q12 25 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M12 5V1 M5 7L3 4M19 7L21 4',
 info:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18M12 11v5m0-9v.3',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 turbo:'M14 2 4 14h7l-1 8 10-13h-7z',
 auto:'M20 8A9 9 0 1 0 21 15 M20 2v6h-6 M10 9l5 3-5 3z',
 close:'M5 5l14 14M19 5 5 19',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',stop:'M6 6h12v12H6z'
 }
</script>
<svg aria-hidden="true" viewBox="0 0 24 24" fill={['stop','spin','turbo'].includes(name)?'currentColor':'none'} stroke="currentColor" stroke-width={name==='spin'?0:1.8}><path d={paths[name]}/></svg>
