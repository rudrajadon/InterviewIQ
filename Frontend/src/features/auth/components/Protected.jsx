import { useAuth } from "../hooks/useAuth";
import { Navigate } from "react-router";
import React from 'react'
import { PageLoader } from "../../../components/ui";

const Protected = ({ children }) => {
    const { loading, user } = useAuth()

    if (loading) {
        return <PageLoader label="Getting things ready…" />
    }

    if (!user) {
        return <Navigate to={'/login'} />
    }

    return children
}

export default Protected
