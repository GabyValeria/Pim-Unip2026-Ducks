using System.Windows;
using System.Windows.Controls;
using Ducks.Desktop.Application.ViewModels;

namespace Ducks.Desktop.UI.Views
{
    public partial class LoginView : Window
    {
        private bool _sincronizando;

        public LoginView(LoginViewModel viewModel)
        {
            InitializeComponent();
            DataContext = viewModel;
        }

        // PasswordBox não suporta binding por segurança; apenas repassa o valor ao ViewModel.
        private void PasswordBox_PasswordChanged(object sender, RoutedEventArgs e)
        {
            if (DataContext is LoginViewModel vm)
            {
                vm.Senha = PasswordBox.Password;
            }

            if (_sincronizando) return;
            _sincronizando = true;
            SenhaVisivel.Text = PasswordBox.Password;
            _sincronizando = false;
        }

        // Campo de texto exibido quando "mostrar senha" está ativo; mantém o PasswordBox (e o ViewModel) em sincronia.
        private void SenhaVisivel_TextChanged(object sender, TextChangedEventArgs e)
        {
            if (_sincronizando) return;
            _sincronizando = true;
            PasswordBox.Password = SenhaVisivel.Text;
            _sincronizando = false;

            if (DataContext is LoginViewModel vm)
            {
                vm.Senha = SenhaVisivel.Text;
            }
        }

        private void MostrarSenhaToggle_Changed(object sender, RoutedEventArgs e)
        {
            var mostrar = MostrarSenhaToggle.IsChecked == true;

            SenhaVisivel.Visibility = mostrar ? Visibility.Visible : Visibility.Collapsed;
            PasswordBox.Visibility = mostrar ? Visibility.Collapsed : Visibility.Visible;
            MostrarSenhaToggle.ToolTip = mostrar ? "Ocultar senha" : "Mostrar senha";

            if (mostrar)
            {
                SenhaVisivel.Focus();
                SenhaVisivel.CaretIndex = SenhaVisivel.Text.Length;
            }
            else
            {
                PasswordBox.Focus();
            }
        }
    }
}