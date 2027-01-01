import { createContext, useContext } from 'react';

// { user, isAdmin, changeUser }. Bus company staff only see their own company's data. This only
// decides what to show: the server checks the rights on every request.
export const SessionContext = createContext({ user: null, isAdmin: false, changeUser: () => {} });
export const useSession = () => useContext(SessionContext);
