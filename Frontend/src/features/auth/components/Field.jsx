import React, { useState } from 'react'
import { Icon } from '../../../components/ui'

// Input with a leading icon, a floating label and an optional show/hide toggle.
const Field = ({ id, label, icon, type = 'text', value, onChange, autoComplete, minLength }) => {
    const [ show, setShow ] = useState(false)
    const isPassword = type === 'password'
    return (
        <div className={`field ${value ? 'field--filled' : ''}`}>
            <span className="field__icon"><Icon name={icon} size={17} /></span>
            <input
                id={id}
                name={id}
                type={isPassword && show ? 'text' : type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder=" "
                autoComplete={autoComplete}
                minLength={minLength}
                required
            />
            <label htmlFor={id}>{label}</label>
            {isPassword && (
                <button type="button" className="field__toggle" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                    <Icon name={show ? 'eyeOff' : 'eye'} size={17} />
                </button>
            )}
        </div>
    )
}

export default Field
