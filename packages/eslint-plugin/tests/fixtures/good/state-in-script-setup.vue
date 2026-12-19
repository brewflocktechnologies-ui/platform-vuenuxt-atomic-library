<!-- file: src/atoms/Good/Good.vue -->
<script setup lang="ts">
import { ref } from 'vue'

// Runs once for each component, so it is not shared.
const open = ref(false)
</script>

<template>
  <button type="button" @click="open = !open">{{ open ? 'Close' : 'Open' }}</button>
</template>
