import React from 'react'
import { useAuth } from '../features/auth/hooks/useAuth'
import { Brand, Icon } from './ui'

const Topbar = ({ children }) => {
    const { user, handleLogout } = useAuth()
    const name = user?.username || user?.email || ''
    return (
        <header className="topbar">
            <Brand />
            <div className="topbar__right">
                {children}
                {name && (
                    <span className="user-chip" title={user?.email}>
                        <span className="user-chip__avatar">{name.slice(0, 1)}</span>
                        <span className="user-chip__name">{name}</span>
                    </span>
                )}
                <button className="icon-button" onClick={handleLogout} aria-label="Log out" title="Log out">
                    <Icon name="logout" size={16} />
                </button>
            </div>
        </header>
    )
}

export default Topbar
