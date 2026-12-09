(() => {
    let dialog, info, timer, busy = false

    async function request(action, method = 'GET') {
        const saved = JSON.parse(localStorage.getItem('XBOARD_ACCESS_TOKEN') || 'null')
        if (!saved?.value || saved.expire && saved.expire < Date.now()) {
            throw new Error('登录已过期，请重新登录。')
        }
        const path = encodeURIComponent(window.settings.secure_path)
        const response = await fetch(`/api/v2/${path}/update/${action}`, {
            method,
            headers: { Accept: 'application/json', Authorization: saved.value },
            cache: 'no-store',
            signal: AbortSignal.timeout(20000),
        })
        const result = await response.json()
        if (!response.ok || !result.data) throw new Error(result.message || '请求失败，请稍后重试。')
        return result.data
    }

    function render() {
        if (!dialog) return
        const pending = info?.update_pending
        dialog.querySelector('[data-update-current]').textContent = info?.current_version || '读取中'
        dialog.querySelector('[data-update-latest]').textContent = info?.latest_version || '读取中'
        const status = info?.deployment_status
        const state = !info ? '正在检查更新…' : pending ? '正在准备更新，网站重启后将自动重新连接。'
            : status?.state === 'failed' ? status.message
            : info?.has_update ? '发现可安装的新版本。' : '当前已是最新发布版本。'
        dialog.querySelector('[data-update-status]').textContent = state
        dialog.querySelector('[data-update-notes]').textContent = info?.update_logs
            ?.map(item => item.message).join('\n\n') || ''
        dialog.querySelector('[data-update-check]').disabled = busy
        dialog.querySelector('[data-update-install]').disabled = busy || pending || !info?.has_update
        dialog.querySelector('[data-update-install]').textContent = pending ? '更新中' : '安装更新'
    }

    async function check() {
        if (busy) return
        busy = true
        render()
        const error = dialog.querySelector('[data-update-error]')
        error.textContent = ''
        try {
            info = await request('check')
            clearTimeout(timer)
            if (info.update_pending && dialog.open) timer = setTimeout(check, 10000)
        } catch (failure) {
            error.textContent = info?.update_pending ? '网站正在重启，正在重新连接。' : failure.message
            if (info?.update_pending && dialog.open) timer = setTimeout(check, 10000)
        } finally {
            busy = false
            render()
        }
    }

    function open() {
        if (!dialog) {
            dialog = document.createElement('dialog')
            dialog.className = 'polarisport-update-dialog'
            dialog.setAttribute('aria-labelledby', 'polarisport-update-heading')
            dialog.innerHTML = `
                <header><h2 id="polarisport-update-heading">系统更新</h2><button type="button" data-update-close>关闭</button></header>
                <dl><div><dt>当前版本</dt><dd data-update-current></dd></div><div><dt>最新版本</dt><dd data-update-latest></dd></div></dl>
                <p data-update-status role="status"></p>
                <pre data-update-notes></pre>
                <p data-update-error role="alert"></p>
                <footer><button type="button" data-update-check>检查更新</button><button type="button" data-update-install disabled>安装更新</button></footer>`
            document.body.append(dialog)
            dialog.querySelector('[data-update-close]').addEventListener('click', () => dialog.close())
            dialog.addEventListener('close', () => clearTimeout(timer))
            dialog.querySelector('[data-update-check]').addEventListener('click', check)
            dialog.querySelector('[data-update-install]').addEventListener('click', async () => {
                if (busy || !info?.has_update || info.update_pending) return
                if (!confirm('安装更新会备份数据并短暂重启网站，是否继续？')) return
                busy = true
                render()
                try {
                    const result = await request('execute', 'POST')
                    if (!result.success) throw new Error(result.message)
                    info.update_pending = true
                    dialog.querySelector('[data-update-error]').textContent = ''
                    if (dialog.open) timer = setTimeout(check, 10000)
                } catch (failure) {
                    dialog.querySelector('[data-update-error]').textContent = failure.message
                } finally {
                    busy = false
                    render()
                }
            })
        }
        dialog.showModal()
        check()
    }

    function mount() {
        const navigation = document.querySelector('aside nav')
        if (!navigation || navigation.querySelector('[data-polarisport-update]')) return
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'polarisport-update-nav'
        button.dataset.polarisportUpdate = ''
        button.textContent = '系统更新'
        button.addEventListener('click', open)
        navigation.append(button)
    }

    new MutationObserver(mount).observe(document.getElementById('root'), { childList: true, subtree: true })
    mount()
})()
