<!-- expect: ds/no-hardcoded-color, ds/no-hardcoded-color -->
<!-- file: src/atoms/Bad/Bad.vue -->
<template>
  <div style="color: #ff0000">Bad</div>
</template>

<style>
.bad {
  background: rgb(0 0 0);
}
</style>
