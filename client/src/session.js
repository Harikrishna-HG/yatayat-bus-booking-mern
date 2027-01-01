import { createContext, useContext } from 'react';

// { user, isChecking, changeUser }. `user` is null for visitors.
export const SessionContext = createContext({ user: null, isChecking: true, changeUser: () => {} });
export const useSession = () => useContext(SessionContext);
