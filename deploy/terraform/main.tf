terraform {
  required_version = ">= 1.6, < 2.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

provider "azurerm" {
  features {}
  subscription_id = var.subscription_id
}

resource "azurerm_resource_group" "quickbite" {
  name     = "${var.name}-rg"
  location = var.location
}

resource "azurerm_virtual_network" "quickbite" {
  name                = "${var.name}-vnet"
  location            = azurerm_resource_group.quickbite.location
  resource_group_name = azurerm_resource_group.quickbite.name
  address_space       = ["10.40.0.0/16"]
}

resource "azurerm_subnet" "app" {
  name                 = "app"
  resource_group_name  = azurerm_resource_group.quickbite.name
  virtual_network_name = azurerm_virtual_network.quickbite.name
  address_prefixes     = ["10.40.1.0/24"]
}

resource "azurerm_network_security_group" "app" {
  name                = "${var.name}-nsg"
  location            = azurerm_resource_group.quickbite.location
  resource_group_name = azurerm_resource_group.quickbite.name

  security_rule {
    name                       = "allow-ssh-from-admin"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "22"
    source_address_prefix      = var.ssh_source_cidr
    destination_address_prefix = "*"
  }

  security_rule {
    name                       = "allow-public-web"
    priority                   = 110
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_ranges    = ["80", "443"]
    source_address_prefix      = "Internet"
    destination_address_prefix = "*"
  }
}

resource "azurerm_public_ip" "app" {
  name                = "${var.name}-ip"
  location            = azurerm_resource_group.quickbite.location
  resource_group_name = azurerm_resource_group.quickbite.name
  allocation_method   = "Static"
  sku                 = "Standard"
  domain_name_label   = var.domain_name_label
}

resource "azurerm_network_interface" "app" {
  name                = "${var.name}-nic"
  location            = azurerm_resource_group.quickbite.location
  resource_group_name = azurerm_resource_group.quickbite.name

  ip_configuration {
    name                          = "app"
    subnet_id                     = azurerm_subnet.app.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.app.id
  }
}

resource "azurerm_network_interface_security_group_association" "app" {
  network_interface_id      = azurerm_network_interface.app.id
  network_security_group_id = azurerm_network_security_group.app.id
}

resource "azurerm_linux_virtual_machine" "app" {
  name                            = "${var.name}-vm"
  location                        = azurerm_resource_group.quickbite.location
  resource_group_name             = azurerm_resource_group.quickbite.name
  network_interface_ids           = [azurerm_network_interface.app.id]
  size                            = var.vm_size
  admin_username                  = var.admin_username
  disable_password_authentication = true
  custom_data                     = filebase64("${path.module}/install-docker.sh")

  admin_ssh_key {
    username   = var.admin_username
    public_key = trimspace(file(pathexpand(var.ssh_public_key_path)))
  }

  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "StandardSSD_LRS"
    disk_size_gb         = 64
  }

  source_image_reference {
    publisher = "Canonical"
    offer     = "0001-com-ubuntu-server-jammy"
    sku       = "22_04-lts-gen2"
    version   = "latest"
  }

  depends_on = [azurerm_network_interface_security_group_association.app]
}
