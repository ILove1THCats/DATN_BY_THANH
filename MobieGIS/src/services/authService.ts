import { createUserWithEmailAndPassword, FirebaseAuthTypes, getAuth, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from "@react-native-firebase/auth";

type AuthResult = {
    success: boolean,
    error?: string,
    user?: FirebaseAuthTypes.User | null
}

const auth = getAuth();

// Type guard để kiểm tra Firebase error
const isFirebaseAuthError = (error: unknown): error is { code: string; message: string } => {
    return typeof error === 'object' && error !== null && 'code' in error;
};

export const AuthService = {
    /**
     * Theo dõi trạng thái đăng nhập của người dùng.
     * @param listener Callback nhận về user hoặc null.
     * @returns Hàm hủy đăng ký listener.
     */
    onAuthStateChanged: (listener: (user: FirebaseAuthTypes.User | null) => void) => {
        return onAuthStateChanged(auth, listener);
    },

    /**
     * Đăng nhập email và mật khẩu
     */
    signInWithEmail: async (email: string, password: string): Promise<AuthResult> => {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            return { success: true, user: userCredential.user };
        } catch (error: unknown) {
            console.error('Lỗi đăng nhập Email/Password:', error);

            // Xử lý các mã lỗi Firebase cụ thể
            let errorMessage = 'Đăng nhập thất bại. Vui lòng thử lại.';

            // Sử dụng type guard
            if (isFirebaseAuthError(error)) {
                if (error.code === 'auth/invalid-email') {
                    errorMessage = 'Email không hợp lệ.';
                } else if (error.code === 'auth/user-disabled') {
                    errorMessage = 'Tài khoản này đã bị khóa.';
                } else if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
                    errorMessage = 'Email hoặc mật khẩu không đúng.';
                } else if (error.code === 'auth/network-request-failed') {
                    errorMessage = 'Lỗi kết nối mạng. Vui lòng kiểm tra internet.';
                } else if (error.code === 'auth/too-many-requests') {
                    errorMessage = 'Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau.';
                }
            } else {
                // Xử lý các lỗi không phải Firebase
                errorMessage = 'Đã xảy ra lỗi không xác định.';
            }
            
            return { success: false, error: errorMessage };
        }
    },

    /**
     * Đăng ký tài khoản mới với email/password
     */
    signUpWithEmail: async (email: string, password: string): Promise<AuthResult> => {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            return { success: true, user: userCredential.user };
        } catch (error: unknown) {
            console.error('Lỗi đăng ký Email/Password:', error);

            let errorMessage = 'Đăng ký thất bại. Vui lòng thử lại.';

            if (isFirebaseAuthError(error)) {
                switch (error.code) {
                    case 'auth/email-already-in-use':
                        errorMessage = 'Email này đã được sử dụng.';
                        break;
                    case 'auth/invalid-email':
                        errorMessage = 'Email không hợp lệ.';
                        break;
                    case 'auth/weak-password':
                        errorMessage = 'Mật khẩu quá yếu. Vui lòng chọn mật khẩu mạnh hơn.';
                        break;
                    case 'auth/operation-not-allowed':
                        errorMessage = 'Phương thức đăng ký này không được kích hoạt.';
                        break;
                    default:
                        errorMessage = 'Đã xảy ra lỗi không xác định.';
                }
            }

            return { success: false, error: errorMessage };
        }
    },

    /**
     * Đăng xuất
     */
    signOut: async (): Promise<{ success: boolean; error?: string }> => {
        try {
            const currentUser = auth.currentUser;

            if (currentUser) {
                await signOut(auth);
            }

            return { success: true };
        } catch (error: any) {
            console.error('Lỗi đăng xuất:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * Lấy user hiện tại từ Firebase
     */
    getCurrentUser: (): FirebaseAuthTypes.User | null => {
        return auth.currentUser;
    },

    /**
     * Gửi email reset password
     */
    resetPassword: async (email: string): Promise<{ success: boolean; error?: string }> => {
        try {
            await sendPasswordResetEmail(auth, email);
            return { success: true };
        } catch (error: any) {
            console.error('Lỗi reset password:', error);
            
            let errorMessage = 'Gửi email reset password thất bại.';
            
            if (isFirebaseAuthError(error)) {
                switch (error.code) {
                    case 'auth/user-not-found':
                        errorMessage = 'Không tìm thấy tài khoản với email này.';
                        break;
                    case 'auth/invalid-email':
                        errorMessage = 'Email không hợp lệ.';
                        break;
                    default:
                        errorMessage = 'Đã xảy ra lỗi không xác định.';
                }
            }
            
            return { success: false, error: errorMessage };
        }
    }
}