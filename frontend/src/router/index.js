import { createRouter, createWebHistory } from 'vue-router'
import Index from '../views/Index.vue'
import User from '../views/User.vue'
import UserOauth2Callback from '../views/user/UserOauth2Callback.vue'
import i18n from '../i18n'
import { useGlobalState } from '../store'
import { DEFAULT_LOCALE } from '../i18n/utils'

const { jwt } = useGlobalState()

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/',
            component: Index,
        },
        // {
        //     path: '/user',
        //     component: User,
        // },
        // {
        //     path: '/user/oauth2/callback',
        //     component: UserOauth2Callback,
        // },
        {
            path: '/admin',
            component: () => import('../views/Admin.vue'),
        },
        {
            path: '/telegram_mail',
            component: () => import('../views/telegram/Mail.vue'),
        },
        {
            name: 'not-found',
            path: '/:pathMatch(.*)*',
            redirect: '/',
        },
    ],
})

router.beforeEach((to, from, next) => {
    i18n.global.locale.value = DEFAULT_LOCALE

    if (Object.prototype.hasOwnProperty.call(to.query, 'jwt')) {
        const jwtQuery = Array.isArray(to.query.jwt) ? to.query.jwt[0] : to.query.jwt
        if (typeof jwtQuery === 'string') {
            jwt.value = jwtQuery
        }
        const query = { ...to.query }
        delete query.jwt
        next({
            path: to.path,
            query,
            hash: to.hash,
            replace: true,
        })
        return
    }

    next()
})

export default router
