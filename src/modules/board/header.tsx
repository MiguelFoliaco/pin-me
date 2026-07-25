import { PinGradient } from "../../icons/pin"


export const Header = () => {
    return (
        <div className='flex z-10  backdrop-blur-sm justify-between items-center w-6/12 p-2 shadow-md rounded-lg fixed top-2 left-0 right-0 mx-auto px-4'>
            <div className="flex items-center justify-center">
                <PinGradient className="w-8 h-8" />
                <p className="text-lg font-semibold ml-2">PinMe</p>
            </div>
            {/* <button className="btn btn-sm btn-secondary">Clear all</button> */}
        </div>
    )
}
