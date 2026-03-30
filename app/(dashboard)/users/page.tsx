import UserList from "@/components/dashboard/users/user-list";

const Users = () => {
    return (
        <div className="min-h-screen bg-gray-50/50 p-6 max-w-7xl mx-auto">
            <h1 className="text-3xl font-bold text-[#1F2050] mb-2">User Management</h1>
            <p className="text-gray-500 mb-8">Manage all registered Quilible users and their roles.</p>
            <UserList />
        </div>
    );
}

export default Users;