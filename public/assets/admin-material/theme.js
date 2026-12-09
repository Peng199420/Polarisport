let navigationGroups = []
const groupDefinitions = [
    { path: '/config', icon: '.tabler-icon-settings' },
    { path: '/server', icon: '.tabler-icon-server' },
    { path: '/finance', icon: '.tabler-icon-cash' },
    { path: '/user', icon: '.tabler-icon-users' },
]

function updateAdminPage() {
    const page = location.hash.slice(1).split('?')[0] || '/'
    if (document.body.dataset.adminPage === page) return
    document.body.dataset.adminPage = page
    expandCurrentGroup(page)
}

function expandCurrentGroup(page) {
    const currentGroup = navigationGroups.find(group =>
        page === group.path || page.startsWith(`${group.path}/`)
    )
    const button = currentGroup?.button
    if (button?.isConnected && button.getAttribute('aria-expanded') === 'false') {
        button.click()
    }
}

updateAdminPage()
window.addEventListener('hashchange', updateAdminPage)

// The distributed React app renders its navigation after this script loads.
const initializedNavigation = new WeakSet()
const navigationObserver = new MutationObserver(() => {
    // React Router also changes the hash through history.pushState.
    updateAdminPage()
    const navigation = document.querySelector('aside nav')
    if (!navigation || initializedNavigation.has(navigation)) return

    initializedNavigation.add(navigation)
    navigation.setAttribute('aria-label', '管理后台导航')
    navigationGroups = groupDefinitions.map(group => ({
        ...group,
        button: navigation.querySelector(`button:has(${group.icon})`),
    }))
    for (const { button, path } of navigationGroups) {
        const currentPage = document.body.dataset.adminPage
        const isCurrentGroup = currentPage === path || currentPage.startsWith(`${path}/`)
        if (button?.getAttribute('aria-expanded') === 'true' && !isCurrentGroup) {
            button.click()
        }
    }
    expandCurrentGroup(document.body.dataset.adminPage)
})

navigationObserver.observe(document.getElementById('root'), {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-current'],
})
