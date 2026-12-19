import { createRouter, createWebHistory } from 'vue-router'
import AtomsPage from './pages/AtomsPage.vue'
import MoleculesPage from './pages/MoleculesPage.vue'
import OrganismsPage from './pages/OrganismsPage.vue'
import TemplatesPage from './pages/TemplatesPage.vue'
import PreviewPage from './pages/PreviewPage.vue'
import ThemeReviewPage from './pages/ThemeReviewPage.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/atoms' },
    { path: '/atoms', component: AtomsPage, meta: { layer: 'atom' } },
    { path: '/molecules', component: MoleculesPage, meta: { layer: 'molecule' } },
    { path: '/organisms', component: OrganismsPage, meta: { layer: 'organism' } },
    { path: '/templates', component: TemplatesPage, meta: { layer: 'template' } },
    { path: '/theme-review', component: ThemeReviewPage, meta: { layer: 'review' } },
    // A template on its own, full screen. The Templates tab shows these in frames.
    { path: '/preview/:name', component: PreviewPage, meta: { preview: true } },
    { path: '/:rest(.*)*', redirect: '/atoms' },
  ],
  scrollBehavior: (to) => (to.hash ? { el: to.hash, top: 80 } : { top: 0 }),
})
