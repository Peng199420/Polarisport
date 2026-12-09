import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import '@fontsource/plus-jakarta-sans/400.css'
import '@fontsource/plus-jakarta-sans/500.css'
import '@fontsource/plus-jakarta-sans/600.css'
import '@fontsource/plus-jakarta-sans/700.css'
import '@fontsource/jetbrains-mono/400.css'
import 'material-symbols/outlined.css'
import './style.css'
import App from './App.vue'
import Icon from './components/Icon.vue'
import Brand from './components/Brand.vue'
import Modal from './components/Modal.vue'
import PageState from './components/PageState.vue'
import Auth from './pages/Auth.vue'
import Dashboard from './pages/Dashboard.vue'
import Plans from './pages/Plans.vue'
import Orders from './pages/Orders.vue'
import Nodes from './pages/Nodes.vue'
import Support from './pages/Support.vue'
import Settings from './pages/Settings.vue'
import Traffic from './pages/Traffic.vue'
import { state } from './api'

const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: '/', redirect: '/dashboard' },
        {
            path: '/:mode(login|register|forget)',
            component: Auth,
            meta: { public: true },
        },
        { path: '/forgetpassword', redirect: '/forget' },
        { path: '/dashboard', component: Dashboard },
        { path: '/plan', alias: ['/plans', '/subscribe'], component: Plans },
        { path: '/plan/:id', component: Plans },
        { path: '/order', alias: '/orders', component: Orders },
        { path: '/order/:tradeNo', component: Orders },
        { path: '/node', alias: ['/nodes', '/server'], component: Nodes },
        { path: '/invite', component: Support },
        { path: '/ticket', alias: '/support', component: Support },
        { path: '/ticket/:id', component: Support },
        { path: '/knowledge', component: Support },
        { path: '/knowledge/:id', component: Support },
        {
            path: '/profile',
            alias: '/settings',
            component: Settings,
        },
        { path: '/traffic', component: Traffic },
        { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
    ],
})
router.beforeEach((to) => {
    if (!to.meta.public && !state.token)
        return { path: '/login', query: { redirect: to.fullPath } }
    if (to.meta.public && state.token && !to.query.verify) return '/dashboard'
})
router.afterEach(() => window.scrollTo(0, 0))

const app = createApp(App)
app.component('Icon', Icon)
    .component('Brand', Brand)
    .component('Modal', Modal)
    .component('PageState', PageState)
app.use(router).mount('#app')
