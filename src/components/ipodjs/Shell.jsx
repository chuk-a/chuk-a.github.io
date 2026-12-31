/* eslint-disable react/prop-types -- React 19 workspace without prop-types package */
// Adapted from tvillarete/ipod-classic-js, e91d2b6 (MIT, Tanner Villarete).
// Dependency-free wrapper matching app/components/Ipod/Styled/index.ts Silver/Black theme.
export function Shell({ $deviceTheme = 'silver', className = '', style, children }) {
    const isBlack = $deviceTheme === 'black';
    return (
        <div
            className={`relative flex flex-col w-full h-full mx-auto rounded-[30px] overflow-hidden ${className}`}
            style={{
                background: isBlack
                    ? 'linear-gradient(180deg, #7d7c7d 0%, #1e1e1e 100%)'
                    : 'linear-gradient(180deg, #e3e3e3 0%, #d6d6d6 100%)',
                boxShadow: isBlack
                    ? 'inset 0 0 2.4em rgba(0,0,0,0.85)'
                    : 'inset 0 0 2.4em #555',
                ...style,
            }}
        >
            {children}
        </div>
    );
}
